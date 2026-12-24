import { type AnaliseArvore, pacotesDaImportacao } from '@kofi/core';
import { obterPrisma } from '../cliente.js';
import type { Prisma } from '../gerado/prisma/client.js';
import { gravarAssuntosEmPacote, idsDosAssuntos } from './arvore.js';

const TIPO_ASSUNTOS = 'assuntos';
/** A transação do job grava a árvore inteira; o padrão de 5 s do Prisma não basta. */
const TEMPO_TRANSACAO_MS = 10 * 60 * 1000;

type StatusImportacao = 'em_andamento' | 'concluida' | 'falhou';

export interface ImportacaoGuardada {
  id: string;
  concursoId: string;
  status: StatusImportacao;
  arquivoNome: string;
  conteudo: string;
}

/** Cria a importação "em andamento" com o arquivo confirmado guardado (ARVORE-04, ARVORE-29). */
export async function criarImportacao(dados: { concursoId: string; adminId: string; arquivoNome: string; conteudo: string; totalLinhas: number }): Promise<string> {
  const criada = await obterPrisma().importacoes.create({
    data: {
      concurso_id: dados.concursoId,
      admin_id: dados.adminId,
      tipo_ativo: TIPO_ASSUNTOS,
      arquivo_nome: dados.arquivoNome,
      conteudo: dados.conteudo,
      total_linhas: dados.totalLinhas,
      status: 'em_andamento',
    },
    select: { id: true },
  });
  return criada.id;
}

/** A importação com o arquivo confirmado, para o job (ARVORE-28). */
export async function lerImportacao(id: string): Promise<ImportacaoGuardada | null> {
  const linha = await obterPrisma().importacoes.findUnique({
    where: { id },
    select: { id: true, concurso_id: true, status: true, arquivo_nome: true, conteudo: true },
  });
  if (!linha) return null;
  return { id: linha.id, concursoId: linha.concurso_id, status: linha.status as StatusImportacao, arquivoNome: linha.arquivo_nome, conteudo: linha.conteudo ?? '' };
}

/** Começo de cada tentativa do job: o total de pacotes e o avanço do zero, fora da transação (ARVORE-25). */
export async function iniciarProcessamento(id: string, pacotesTotal: number): Promise<void> {
  await obterPrisma().importacoes.update({ where: { id }, data: { pacotes_total: pacotesTotal, pacotes_processados: 0 } });
}

/** O avanço, por outra conexão: a tela vê cada pacote antes do commit (ARVORE-25). */
export async function registrarAvancoImportacao(id: string, pacotesProcessados: number): Promise<void> {
  await obterPrisma().importacoes.update({ where: { id }, data: { pacotes_processados: pacotesProcessados } });
}

/** Fecha a importação dentro da transação dos assuntos: contagens, recusadas e "concluída" saem juntas com as linhas (ARVORE-04, ARVORE-07). */
async function concluirImportacao(tx: Prisma.TransactionClient, id: string, analise: AnaliseArvore): Promise<void> {
  const { count } = await tx.importacoes.updateMany({
    where: { id, status: 'em_andamento' },
    data: {
      status: 'concluida',
      finalizado_em: new Date(),
      linhas_inseridas: analise.novos.length,
      linhas_atualizadas: analise.alterados.length,
      linhas_mantidas: analise.iguais,
      linhas_erro: analise.recusadas.length,
      log_erros_json: analise.recusadas.map((recusa) => ({ ...recusa })),
    },
  });
  // Outra mão tirou a importação de "em andamento": nada desta tentativa fica gravado.
  if (count === 0) throw new Error(`importação ${id} não está mais em andamento`);
}

/**
 * Grava a análise numa transação só: os pacotes nível por nível e o fechamento da importação. Tudo ou
 * nada (ARVORE-16); o avanço de cada pacote é avisado a `aoAvancar`, que grava fora dela.
 */
export async function gravarImportacaoArvore(
  importacao: { id: string; concursoId: string },
  analise: AnaliseArvore,
  aoAvancar: (pacotesProcessados: number) => Promise<void>,
): Promise<void> {
  const pacotes = pacotesDaImportacao(analise);
  await obterPrisma().$transaction(
    async (tx) => {
      const ids = await idsDosAssuntos(tx, importacao.concursoId);
      for (const [indice, pacote] of pacotes.entries()) {
        await gravarAssuntosEmPacote(tx, importacao.concursoId, pacote, ids);
        await aoAvancar(indice + 1);
      }
      await concluirImportacao(tx, importacao.id, analise);
    },
    { timeout: TEMPO_TRANSACAO_MS, maxWait: TEMPO_TRANSACAO_MS },
  );
}
