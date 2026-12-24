import { type AnaliseRaioX, gerarId, pacotesDaImportacao } from '@kofi/core';
import { obterPrisma } from '../cliente.js';
import type { Prisma } from '../gerado/prisma/client.js';
import { registrarAuditoria } from './auditoria.js';
import { gravarAssuntosEmPacote, idsDosAssuntos } from './raiox.js';

/** O tipo gravado em `importacoes.tipo_ativo`: a tabela que a importação do Raio X grava. */
const TIPO_ASSUNTOS = 'assuntos';
/** A transação do job grava o Raio X inteiro; o padrão de 5 s do Prisma não basta. */
const TEMPO_TRANSACAO_MS = 10 * 60 * 1000;
/** Mais que as 3 tentativas de 15 min do job e as esperas entre elas: passado isso, ninguém está gravando. */
const PRESA_APOS_MS = 60 * 60 * 1000;

type StatusImportacao = 'em_andamento' | 'concluida' | 'falhou';

export interface ImportacaoGuardada {
  id: string;
  concursoId: string;
  status: StatusImportacao;
  arquivoNome: string;
  conteudo: string;
}

/** Fecha como "falhou" uma importação que ainda está em andamento, com a auditoria em nome de quem a confirmou (ARVORE-16, ARVORE-23). */
async function falharNaTx(tx: Prisma.TransactionClient, id: string): Promise<void> {
  const linha = await tx.importacoes.findUnique({ where: { id }, select: { status: true, admin_id: true, concurso_id: true } });
  if (linha?.status !== 'em_andamento') return;
  await tx.importacoes.update({ where: { id }, data: { status: 'falhou', finalizado_em: new Date() } });
  await registrarAuditoria(tx, {
    atorId: linha.admin_id,
    acao: 'assuntos.importacao_falhou',
    entidade: 'importacoes',
    entidadeId: id,
    antes: null,
    depois: { concursoId: linha.concurso_id },
    ip: null,
  });
}

/**
 * Cria a importação "em andamento" com o arquivo confirmado guardado e a auditoria "iniciada", numa
 * transação (ARVORE-04, ARVORE-23, ARVORE-29). Devolve `null` quando já há uma em andamento para o
 * concurso: o índice único parcial decide, também entre duas confirmações simultâneas (ARVORE-20,
 * ARVORE-27). Antes, a que está presa há mais de 1 hora é fechada como "falhou".
 */
export async function criarImportacao(dados: {
  concursoId: string;
  adminId: string;
  arquivoNome: string;
  conteudo: string;
  totalLinhas: number;
  ip?: string | null;
}): Promise<string | null> {
  return obterPrisma().$transaction(async (tx) => {
    const presas = await tx.importacoes.findMany({
      where: { concurso_id: dados.concursoId, tipo_ativo: TIPO_ASSUNTOS, status: 'em_andamento', created_at: { lt: new Date(Date.now() - PRESA_APOS_MS) } },
      select: { id: true },
    });
    for (const presa of presas) await falharNaTx(tx, presa.id);

    const [criada] = await tx.$queryRaw<{ id: string }[]>`
      INSERT INTO importacoes (id, concurso_id, admin_id, tipo_ativo, arquivo_nome, conteudo, total_linhas, status)
      VALUES (${gerarId()}::uuid, ${dados.concursoId}::uuid, ${dados.adminId}::uuid, ${TIPO_ASSUNTOS}, ${dados.arquivoNome}, ${dados.conteudo}, ${dados.totalLinhas}, 'em_andamento')
      ON CONFLICT (concurso_id, tipo_ativo) WHERE status = 'em_andamento' DO NOTHING
      RETURNING id::text AS id`;
    if (!criada) return null;
    await registrarAuditoria(tx, {
      atorId: dados.adminId,
      acao: 'assuntos.importacao_iniciada',
      entidade: 'importacoes',
      entidadeId: criada.id,
      antes: null,
      depois: { concursoId: dados.concursoId, arquivoNome: dados.arquivoNome, totalLinhas: dados.totalLinhas },
      ip: dados.ip ?? null,
    });
    return criada.id;
  });
}

/** Fecha como "falhou" a importação ainda em andamento: tentativas do job esgotadas ou job que não saiu (ARVORE-16). */
export async function marcarImportacaoFalhou(id: string): Promise<void> {
  await obterPrisma().$transaction((tx) => falharNaTx(tx, id));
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

export interface ResumoImportacao {
  id: string;
  status: StatusImportacao;
  criadaEm: Date;
  adminNome: string | null;
  pacotesProcessados: number;
  pacotesTotal: number;
  contagens: { criados: number; alterados: number; mantidos: number; recusados: number };
  recusadas: { linha: number; coluna: string; motivo: string }[];
}

/** A última importação do Raio X do concurso, para a tela (ARVORE-25, ARVORE-26). */
export async function ultimaImportacao(concursoId: string): Promise<ResumoImportacao | null> {
  const linha = await obterPrisma().importacoes.findFirst({
    where: { concurso_id: concursoId, tipo_ativo: TIPO_ASSUNTOS },
    orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      status: true,
      created_at: true,
      pacotes_processados: true,
      pacotes_total: true,
      linhas_inseridas: true,
      linhas_atualizadas: true,
      linhas_mantidas: true,
      linhas_erro: true,
      log_erros_json: true,
      usuarios: { select: { nome: true } },
    },
  });
  if (!linha) return null;
  return {
    id: linha.id,
    status: linha.status as StatusImportacao,
    criadaEm: linha.created_at,
    adminNome: linha.usuarios?.nome ?? null,
    pacotesProcessados: linha.pacotes_processados,
    pacotesTotal: linha.pacotes_total,
    contagens: { criados: linha.linhas_inseridas, alterados: linha.linhas_atualizadas, mantidos: linha.linhas_mantidas, recusados: linha.linhas_erro },
    recusadas: linha.log_erros_json as ResumoImportacao['recusadas'],
  };
}

/** Começo de cada tentativa do job: o total de pacotes e o avanço do zero, fora da transação (ARVORE-25). */
export async function iniciarProcessamento(id: string, pacotesTotal: number): Promise<void> {
  await obterPrisma().importacoes.update({ where: { id }, data: { pacotes_total: pacotesTotal, pacotes_processados: 0 } });
}

/** O avanço, por outra conexão: a tela vê cada pacote antes do commit (ARVORE-25). */
export async function registrarAvancoImportacao(id: string, pacotesProcessados: number): Promise<void> {
  await obterPrisma().importacoes.update({ where: { id }, data: { pacotes_processados: pacotesProcessados } });
}

/**
 * Fecha a importação dentro da transação dos assuntos: contagens, recusadas, "concluída" e a auditoria
 * saem juntas com as linhas (ARVORE-04, ARVORE-07, ARVORE-23).
 */
async function concluirImportacao(tx: Prisma.TransactionClient, id: string, analise: AnaliseRaioX): Promise<void> {
  const contagens = { criados: analise.novos.length, alterados: analise.alterados.length, mantidos: analise.iguais, recusados: analise.recusadas.length };
  const { count } = await tx.importacoes.updateMany({
    where: { id, status: 'em_andamento' },
    data: {
      status: 'concluida',
      finalizado_em: new Date(),
      linhas_inseridas: contagens.criados,
      linhas_atualizadas: contagens.alterados,
      linhas_mantidas: contagens.mantidos,
      linhas_erro: contagens.recusados,
      log_erros_json: analise.recusadas.map((recusa) => ({ ...recusa })),
    },
  });
  // Outra mão tirou a importação de "em andamento": nada desta tentativa fica gravado.
  if (count === 0) throw new Error(`importação ${id} não está mais em andamento`);
  const { admin_id: atorId, concurso_id: concursoId } = await tx.importacoes.findUniqueOrThrow({ where: { id }, select: { admin_id: true, concurso_id: true } });
  await registrarAuditoria(tx, {
    atorId,
    acao: 'assuntos.importacao_concluida',
    entidade: 'importacoes',
    entidadeId: id,
    antes: null,
    depois: { concursoId, ...contagens },
    ip: null,
  });
}

/**
 * Grava a análise numa transação só: os pacotes nível por nível e o fechamento da importação. Tudo ou
 * nada (ARVORE-16); o avanço de cada pacote é avisado a `aoAvancar`, que grava fora dela.
 *
 * Duas execuções da mesma importação passam uma de cada vez (ARVORE-20): a trava é consultiva
 * (`pg_advisory_xact_lock`), não da linha, porque `aoAvancar` atualiza a linha da importação por outra conexão. A segunda, ao
 * entrar, já encontra a importação fora de "em andamento" e não grava nada.
 */
export async function gravarImportacaoRaioX(
  importacao: { id: string; concursoId: string },
  analise: AnaliseRaioX,
  aoAvancar: (pacotesProcessados: number) => Promise<void>,
): Promise<void> {
  const pacotes = pacotesDaImportacao(analise);
  await obterPrisma().$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${importacao.id}))`;
      const atual = await tx.importacoes.findUnique({ where: { id: importacao.id }, select: { status: true } });
      if (atual?.status !== 'em_andamento') return;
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
