import { type ApostilaDaImportacao, type ArquivoRecusado, gerarId, pacotesDeApostilas } from '@kofi/core';
import { obterPrisma } from '../cliente.js';
import type { Prisma } from '../gerado/prisma/client.js';
import { erroSemConteudo, gravarImportacao } from './importacoes.js';

/** Os subtópicos (nível 3) do Raio X do concurso, código → id, para ligar cada apostila ao dela (CONTEUDO-04). */
export async function lerReferenciasApostilas(concursoId: string): Promise<{ subtopicos: Map<string, string> }> {
  const subtopicos = await obterPrisma().assuntos.findMany({ where: { concurso_id: concursoId, nivel_arvore: 3 }, select: { id: true, codigo: true } });
  return { subtopicos: new Map(subtopicos.map(({ id, codigo }) => [codigo, id])) };
}

/** O Markdown das apostilas do concurso com os códigos dados, para a prévia comparar com o envio (CONTEUDO-01). */
export async function listarApostilasParaComparar(concursoId: string, codigos: readonly string[]): Promise<Map<string, string>> {
  const linhas = await obterPrisma().conteudos.findMany({
    where: { concurso_id: concursoId, codigo: { in: [...codigos] } },
    select: { codigo: true, corpo_md: true },
  });
  return new Map(linhas.map(({ codigo, corpo_md }) => [codigo, corpo_md]));
}

type Contagens = { criados: number; alterados: number; mantidos: number; recusados: number };

/**
 * Grava um pacote: insere as apostilas que o concurso ainda não tem, publicadas e na versão 1, e liga cada
 * uma ao subtópico do nome, relido na transação (CONTEUDO-09, N2). Devolve quantas inseriu.
 */
async function gravarApostilasEmPacote(
  tx: Prisma.TransactionClient,
  concursoId: string,
  pacote: readonly ApostilaDaImportacao[],
  subtopicoIdPorCodigo: ReadonlyMap<string, string>,
): Promise<number> {
  const subtopicoDe = (apostila: ApostilaDaImportacao): string => {
    const id = subtopicoIdPorCodigo.get(apostila.subtopicoCodigo);
    if (id === undefined) throw new Error(`o subtópico ${apostila.subtopicoCodigo} saiu do Raio X durante a importação`);
    return id;
  };
  const inseridas = await tx.conteudos.createManyAndReturn({
    data: pacote.map((apostila) => ({
      id: gerarId(),
      concurso_id: concursoId,
      codigo: apostila.codigo,
      titulo: apostila.titulo,
      trilha: apostila.trilha,
      duracao_estimada_min: apostila.duracaoMin,
      corpo_md: apostila.corpoMd,
      status: 'publicado' as const,
      versao: 1,
    })),
    skipDuplicates: true,
    select: { id: true, codigo: true },
  });
  const porCodigo = new Map(pacote.map((apostila) => [apostila.codigo, apostila]));
  await tx.conteudo_assuntos.createMany({
    data: inseridas.flatMap(({ id, codigo }) => {
      const apostila = porCodigo.get(codigo);
      return apostila ? [{ conteudo_id: id, assunto_id: subtopicoDe(apostila) }] : [];
    }),
  });
  return inseridas.length;
}

/**
 * A importação de apostilas: as válidas em pacotes de 50, numa transação só, com a importação fechada
 * "concluída" e as contagens do que cada pacote gravou (CONTEUDO-02, CONTEUDO-08, CONTEUDO-09). Os
 * recusados só vão para o resultado da importação (N3).
 */
export async function gravarImportacaoApostilas(
  importacao: { id: string; concursoId: string },
  analise: { validas: readonly ApostilaDaImportacao[]; recusadas: readonly ArquivoRecusado[] },
  aoAvancar: (pacotesProcessados: number) => Promise<void>,
): Promise<void> {
  const contagens: Contagens = { criados: 0, alterados: 0, mantidos: 0, recusados: analise.recusadas.length };
  try {
    await gravarImportacao({
      importacao,
      tipo: 'conteudos',
      pacotes: pacotesDeApostilas(analise.validas),
      contagens: () => contagens,
      recusadas: analise.recusadas,
      abrirGravacao: async (tx) => {
        const subtopicos = await tx.assuntos.findMany({ where: { concurso_id: importacao.concursoId, nivel_arvore: 3 }, select: { id: true, codigo: true } });
        const subtopicoIdPorCodigo = new Map(subtopicos.map(({ id, codigo }) => [codigo, id]));
        return async (pacote) => {
          const criadas = await gravarApostilasEmPacote(tx, importacao.concursoId, pacote, subtopicoIdPorCodigo);
          contagens.criados += criadas;
          contagens.mantidos += pacote.length - criadas;
        };
      },
      aoAvancar,
    });
  } catch (erro) {
    // O Markdown das apostilas não vai para o log.
    throw erroSemConteudo(erro, 'das apostilas');
  }
}
