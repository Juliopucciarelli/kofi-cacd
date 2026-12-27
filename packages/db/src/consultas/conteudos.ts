import { type ApostilaDaImportacao, type ArquivoRecusado, gerarId, pacotesDeApostilas } from '@kofi/core';
import { obterPrisma } from '../cliente.js';
import { Prisma } from '../gerado/prisma/client.js';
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

export type ApostilaDaLista = {
  id: string;
  codigo: string;
  titulo: string;
  trilha: 'iniciante' | 'avancado';
  status: 'rascunho' | 'publicado' | 'arquivado';
  duracaoMin: number;
  versao: number;
};

type FiltrosApostilas = {
  concursoId: string;
  pagina: number;
  porPagina: number;
  trilha?: ApostilaDaLista['trilha'];
  status?: ApostilaDaLista['status'];
  /** Trecho do código ou do título; `%`, `_` e `\` valem como letras. */
  q?: string;
};

/**
 * Uma página das apostilas do concurso, em ordem de código, e o total com os mesmos filtros: trilha,
 * status e o trecho no código ou no título, sem diferença de maiúsculas e acentos (CONTEUDO-16, CONTEUDO-17).
 */
export async function listarApostilas(filtros: FiltrosApostilas): Promise<{ linhas: ApostilaDaLista[]; total: number }> {
  const condicoes = [Prisma.sql`concurso_id = ${filtros.concursoId}::uuid`];
  if (filtros.trilha) condicoes.push(Prisma.sql`trilha = ${filtros.trilha}::trilha_estudo`);
  if (filtros.status) condicoes.push(Prisma.sql`status = ${filtros.status}::status_publicacao`);
  if (filtros.q) {
    const literal = filtros.q.replace(/[\\%_]/g, (caractere) => `\\${caractere}`);
    condicoes.push(Prisma.sql`f_unaccent(codigo || ' ' || titulo) ILIKE '%' || f_unaccent(${literal}) || '%' ESCAPE '\\'`);
  }
  const onde = Prisma.join(condicoes, ' AND ');
  const prisma = obterPrisma();
  const [linhas, [contagem]] = await Promise.all([
    prisma.$queryRaw<ApostilaDaLista[]>`
      SELECT id::text AS id, codigo, titulo, trilha::text AS trilha, status::text AS status,
             duracao_estimada_min AS "duracaoMin", versao
        FROM conteudos
       WHERE ${onde}
       ORDER BY codigo
       LIMIT ${filtros.porPagina}::int OFFSET ${(filtros.pagina - 1) * filtros.porPagina}::int`,
    prisma.$queryRaw<{ total: number }[]>`SELECT count(*)::int AS total FROM conteudos WHERE ${onde}`,
  ]);
  return { linhas, total: contagem?.total ?? 0 };
}

type Contagens = { criados: number; alterados: number; mantidos: number; recusados: number };

/**
 * Grava um pacote numa instrução só, que classifica cada apostila no próprio banco (review R5): a que o
 * concurso não tem é inserida publicada, na versão 1, e ligada ao subtópico do nome, relido na transação
 * (CONTEUDO-09, N2); a que existe com outro Markdown troca título, Markdown e duração e soma 1 à versão,
 * sem tocar em status, `amostra_free` e vínculo (CONTEUDO-10); a de Markdown igual não é escrita, nem o
 * `updated_at` (CONTEUDO-11). A trava de linha do Postgres ordena esta escrita e a do CRUD.
 */
async function gravarApostilasEmPacote(
  tx: Prisma.TransactionClient,
  concursoId: string,
  pacote: readonly ApostilaDaImportacao[],
  subtopicoIdPorCodigo: ReadonlyMap<string, string>,
): Promise<{ criadas: number; alteradas: number }> {
  const subtopicoDe = (apostila: ApostilaDaImportacao): string => {
    const id = subtopicoIdPorCodigo.get(apostila.subtopicoCodigo);
    if (id === undefined) throw new Error(`o subtópico ${apostila.subtopicoCodigo} saiu do Raio X durante a importação`);
    return id;
  };
  const gravadas = await tx.$queryRaw<{ id: string; codigo: string; inserida: boolean }[]>`
    INSERT INTO conteudos (id, concurso_id, codigo, titulo, trilha, duracao_estimada_min, corpo_md, status, versao)
    SELECT d.id, ${concursoId}::uuid, d.codigo, d.titulo, d.trilha::trilha_estudo, d.duracao, d.corpo, 'publicado', 1
      FROM unnest(
        ${pacote.map(() => gerarId())}::uuid[],
        ${pacote.map(({ codigo }) => codigo)}::text[],
        ${pacote.map(({ titulo }) => titulo)}::text[],
        ${pacote.map(({ trilha }) => trilha)}::text[],
        ${pacote.map(({ duracaoMin }) => duracaoMin)}::int[],
        ${pacote.map(({ corpoMd }) => corpoMd)}::text[]
      ) AS d(id, codigo, titulo, trilha, duracao, corpo)
    ON CONFLICT (concurso_id, codigo) DO UPDATE
      SET titulo = EXCLUDED.titulo,
          corpo_md = EXCLUDED.corpo_md,
          duracao_estimada_min = EXCLUDED.duracao_estimada_min,
          versao = conteudos.versao + 1,
          updated_at = now()
      WHERE conteudos.corpo_md IS DISTINCT FROM EXCLUDED.corpo_md
    RETURNING id::text AS id, codigo, (xmax = 0) AS inserida`;
  const porCodigo = new Map(pacote.map((apostila) => [apostila.codigo, apostila]));
  const inseridas = gravadas.filter(({ inserida }) => inserida);
  await tx.conteudo_assuntos.createMany({
    data: inseridas.flatMap(({ id, codigo }) => {
      const apostila = porCodigo.get(codigo);
      return apostila ? [{ conteudo_id: id, assunto_id: subtopicoDe(apostila) }] : [];
    }),
  });
  return { criadas: inseridas.length, alteradas: gravadas.length - inseridas.length };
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
          const { criadas, alteradas } = await gravarApostilasEmPacote(tx, importacao.concursoId, pacote, subtopicoIdPorCodigo);
          contagens.criados += criadas;
          contagens.alterados += alteradas;
          contagens.mantidos += pacote.length - criadas - alteradas;
        };
      },
      aoAvancar,
    });
  } catch (erro) {
    // O Markdown das apostilas não vai para o log.
    throw erroSemConteudo(erro, 'das apostilas');
  }
}
