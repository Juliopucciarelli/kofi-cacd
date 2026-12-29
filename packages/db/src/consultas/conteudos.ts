import type { AcaoEmMassaReq, ExclusaoApostilasRes, MoverReq, MovimentoRes } from '@kofi/contracts';
import { type ApostilaDaImportacao, type ArquivoRecusado, codigoDaApostila, ErroDominio, gerarId, pacotesDeApostilas } from '@kofi/core';
import { obterPrisma } from '../cliente.js';
import { Prisma } from '../gerado/prisma/client.js';
import { type AtorAuditoria, registrarAuditoria } from './auditoria.js';
import { trechoSemAcento } from './busca.js';
import { lerDestino, travarItens } from './em-massa.js';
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
  /** Só as apostilas cujo subtópico está sob esta frente (nível 1). */
  frenteId?: string;
  /** Trecho do código ou do título; `%`, `_` e `\` valem como letras. */
  q?: string;
};

/**
 * Uma página das apostilas do concurso, em ordem de código, e o total com os mesmos filtros: trilha,
 * status, frente e o trecho no código ou no título, sem diferença de maiúsculas e acentos (CONTEUDO-16,
 * CONTEUDO-17, ADMIMP-15).
 */
export async function listarApostilas(filtros: FiltrosApostilas): Promise<{ linhas: ApostilaDaLista[]; total: number }> {
  const condicoes = [Prisma.sql`concurso_id = ${filtros.concursoId}::uuid`];
  if (filtros.trilha) condicoes.push(Prisma.sql`trilha = ${filtros.trilha}::trilha_estudo`);
  if (filtros.status) condicoes.push(Prisma.sql`status = ${filtros.status}::status_publicacao`);
  if (filtros.frenteId) {
    // O vínculo é com o subtópico (nível 3); o pai dele é o item, e o pai do item é a frente.
    condicoes.push(Prisma.sql`EXISTS (
      SELECT 1 FROM conteudo_assuntos ca
        JOIN assuntos s ON s.id = ca.assunto_id
        JOIN assuntos i ON i.id = s.pai_id
       WHERE ca.conteudo_id = conteudos.id AND i.pai_id = ${filtros.frenteId}::uuid)`);
  }
  if (filtros.q) condicoes.push(trechoSemAcento(Prisma.sql`codigo || ' ' || titulo`, filtros.q));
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

export type Frente = { id: string; codigo: string; nome: string };

/** As frentes (assuntos sem pai, nível 1) do Raio X do concurso, em ordem de código (ADMIMP-10, ADMIMP-15). */
export function listarFrentes(concursoId: string): Promise<Frente[]> {
  return obterPrisma().assuntos.findMany({
    where: { concurso_id: concursoId, nivel_arvore: 1 },
    orderBy: { codigo: 'asc' },
    select: { id: true, codigo: true, nome: true },
  });
}

export type SubtopicoSugerido = { id: string; codigo: string; nome: string; frenteId: string };

type BuscaSubtopicos = { concursoId: string; frenteId?: string; q?: string; limite: number };

/**
 * Os primeiros subtópicos (nível 3) do concurso, em ordem de código, com a frente de cada um: só os da
 * frente dada e só os que têm o trecho no código ou no nome, sem diferença de maiúsculas e acentos (ADMIMP-11).
 */
export function buscarSubtopicos({ concursoId, frenteId, q, limite }: BuscaSubtopicos): Promise<SubtopicoSugerido[]> {
  const condicoes = [Prisma.sql`s.concurso_id = ${concursoId}::uuid`, Prisma.sql`s.nivel_arvore = 3`];
  if (frenteId) condicoes.push(Prisma.sql`i.pai_id = ${frenteId}::uuid`);
  if (q) condicoes.push(trechoSemAcento(Prisma.sql`s.codigo || ' ' || s.nome`, q));
  return obterPrisma().$queryRaw<SubtopicoSugerido[]>`
    SELECT s.id::text AS id, s.codigo, s.nome, i.pai_id::text AS "frenteId"
      FROM assuntos s
      JOIN assuntos i ON i.id = s.pai_id
     WHERE ${Prisma.join(condicoes, ' AND ')}
     ORDER BY s.codigo
     LIMIT ${limite}::int`;
}

export type ApostilaCompleta = ApostilaDaLista & { concursoId: string; corpoMd: string; subtopico: { codigo: string; nome: string } };

/** Uma apostila com o Markdown e o subtópico do vínculo, ou null (CONTEUDO-19). */
export async function buscarApostila(id: string): Promise<ApostilaCompleta | null> {
  const apostila = await obterPrisma().conteudos.findUnique({
    where: { id },
    select: {
      id: true,
      concurso_id: true,
      codigo: true,
      titulo: true,
      trilha: true,
      status: true,
      duracao_estimada_min: true,
      versao: true,
      corpo_md: true,
      conteudo_assuntos: { select: { assuntos: { select: { codigo: true, nome: true } } }, take: 1 },
    },
  });
  if (!apostila) return null;
  const subtopico = apostila.conteudo_assuntos[0]?.assuntos ?? { codigo: '', nome: '' };
  return {
    id: apostila.id,
    concursoId: apostila.concurso_id,
    codigo: apostila.codigo,
    titulo: apostila.titulo,
    trilha: apostila.trilha,
    status: apostila.status,
    duracaoMin: apostila.duracao_estimada_min,
    versao: apostila.versao,
    corpoMd: apostila.corpo_md,
    subtopico,
  };
}

type NovaApostila = {
  concursoId: string;
  subtopicoId: string;
  trilha: ApostilaDaLista['trilha'];
  titulo: string;
  corpoMd: string;
  duracaoMin: number;
};

/** Quem fez a mudança, para a auditoria (CONTEUDO-23). */
type Ator = { id: string; ip: string | null };

type Retrato = { codigo: string; titulo: string; duracao_estimada_min: number; status: string; versao: number; corpo_md: string };

/** O que a auditoria guarda da apostila: sem o Markdown, só o tamanho dele (design.md, Tech Decisions). */
function retratoDaApostila(linha: Retrato) {
  return {
    codigo: linha.codigo,
    titulo: linha.titulo,
    duracaoMin: linha.duracao_estimada_min,
    status: linha.status,
    versao: linha.versao,
    tamanhoMarkdown: linha.corpo_md.length,
  };
}

/** A apostila travada até o fim da transação (`FOR UPDATE`), ou `nao_encontrado`. */
async function travarApostila(tx: Prisma.TransactionClient, id: string): Promise<Retrato> {
  const [atual] = await tx.$queryRaw<Retrato[]>`
    SELECT codigo, titulo, duracao_estimada_min, status::text AS status, versao, corpo_md FROM conteudos WHERE id = ${id}::uuid FOR UPDATE`;
  if (!atual) throw new ErroDominio('nao_encontrado');
  return atual;
}

/**
 * Cria a apostila como a importação cria uma nova: publicada, versão 1 e ligada só ao subtópico, conferido
 * na transação como de nível 3 do concurso (CONTEUDO-18, N2). Já existindo a do subtópico e da trilha, nada
 * é gravado e sai `apostila_ja_existe`. A auditoria `conteudos.criado` vai na mesma transação (CONTEUDO-23).
 * Devolve o id.
 */
export async function criarApostila(dados: NovaApostila, ator: Ator): Promise<string> {
  return obterPrisma().$transaction(async (tx) => {
    const subtopico = await tx.assuntos.findFirst({ where: { id: dados.subtopicoId, concurso_id: dados.concursoId, nivel_arvore: 3 }, select: { codigo: true } });
    if (!subtopico) throw new ErroDominio('nao_encontrado');
    const codigo = codigoDaApostila(subtopico.codigo, dados.trilha);
    const [criada] = await tx.$queryRaw<{ id: string }[]>`
      INSERT INTO conteudos (id, concurso_id, codigo, titulo, trilha, duracao_estimada_min, corpo_md, status, versao)
      VALUES (${gerarId()}::uuid, ${dados.concursoId}::uuid, ${codigo}, ${dados.titulo},
              ${dados.trilha}::trilha_estudo, ${dados.duracaoMin}::int, ${dados.corpoMd}, 'publicado', 1)
      ON CONFLICT (concurso_id, codigo) DO NOTHING
      RETURNING id::text AS id`;
    if (!criada) throw new ErroDominio('apostila_ja_existe');
    await tx.conteudo_assuntos.create({ data: { conteudo_id: criada.id, assunto_id: dados.subtopicoId } });
    const depois = retratoDaApostila({ codigo, titulo: dados.titulo, duracao_estimada_min: dados.duracaoMin, status: 'publicado', versao: 1, corpo_md: dados.corpoMd });
    await registrarAuditoria(tx, { atorId: ator.id, acao: 'conteudos.criado', entidade: 'conteudos', entidadeId: criada.id, antes: null, depois, ip: ator.ip });
    return criada.id;
  });
}

type EdicaoApostila = { titulo: string; duracaoMin: number; status: ApostilaDaLista['status']; corpoMd: string };

/**
 * Grava título, duração, status e Markdown, com a apostila travada; a versão sobe 1 só quando o Markdown
 * muda, e a duração não é recalculada (CONTEUDO-19). Apostila que não existe dá `nao_encontrado`. A
 * auditoria `conteudos.editado`, com antes e depois, vai na mesma transação (CONTEUDO-23).
 */
export async function editarApostila(id: string, dados: EdicaoApostila, ator: Ator): Promise<void> {
  await obterPrisma().$transaction(async (tx) => {
    const atual = await travarApostila(tx, id);
    const versao = atual.corpo_md === dados.corpoMd ? atual.versao : atual.versao + 1;
    await tx.conteudos.update({
      where: { id },
      data: { titulo: dados.titulo, duracao_estimada_min: dados.duracaoMin, status: dados.status, corpo_md: dados.corpoMd, versao, updated_at: new Date() },
    });
    const depois = retratoDaApostila({ codigo: atual.codigo, titulo: dados.titulo, duracao_estimada_min: dados.duracaoMin, status: dados.status, versao, corpo_md: dados.corpoMd });
    await registrarAuditoria(tx, { atorId: ator.id, acao: 'conteudos.editado', entidade: 'conteudos', entidadeId: id, antes: retratoDaApostila(atual), depois, ip: ator.ip });
  });
}

/**
 * Exclui a apostila e, pelo `ON DELETE CASCADE`, o vínculo com o subtópico. Com a apostila travada, a leitura
 * de um aluno não entra no meio: com alguma em `conclusoes_aula`, nada é excluído e sai `apostila_ja_lida`
 * (CONTEUDO-20, N4). A auditoria `conteudos.excluido` vai na mesma transação (CONTEUDO-23).
 */
export async function excluirApostila(id: string, ator: Ator): Promise<void> {
  await obterPrisma().$transaction(async (tx) => {
    const atual = await travarApostila(tx, id);
    if ((await excluirNaTx(tx, id, retratoDaApostila(atual), ator)) === 'ja_lida') throw new ErroDominio('apostila_ja_lida');
  });
}

/**
 * Exclui uma apostila já travada, com a auditoria `conteudos.excluido` na mesma transação; a lida por algum aluno
 * (`conclusoes_aula`) fica como está e volta `'ja_lida'`, sem escrita (CONTEUDO-20, ARVORE-50).
 */
async function excluirNaTx(tx: Prisma.TransactionClient, id: string, antes: Prisma.InputJsonObject, ator: Ator): Promise<'excluida' | 'ja_lida'> {
  if ((await tx.conclusoes_aula.count({ where: { conteudo_id: id }, take: 1 })) > 0) return 'ja_lida';
  await tx.conteudos.delete({ where: { id } });
  await registrarAuditoria(tx, { atorId: ator.id, acao: 'conteudos.excluido', entidade: 'conteudos', entidadeId: id, antes, depois: null, ip: ator.ip });
  return 'excluida';
}

type ApostilaTravada = { id: string; codigo: string; trilha: ApostilaDaLista['trilha']; subtopico: string | null };

/** As apostilas do concurso entre as dadas, com o código do subtópico, travadas até o fim da transação, em ordem de id. */
async function travarApostilas(tx: Prisma.TransactionClient, concursoId: string, ids: readonly string[]): Promise<ApostilaTravada[]> {
  return tx.$queryRaw<ApostilaTravada[]>`
    SELECT c.id::text AS id, c.codigo, c.trilha::text AS trilha,
           (SELECT a.codigo FROM conteudo_assuntos ca JOIN assuntos a ON a.id = ca.assunto_id
             WHERE ca.conteudo_id = c.id ORDER BY a.codigo LIMIT 1) AS subtopico
      FROM conteudos c
     WHERE c.concurso_id = ${concursoId}::uuid AND c.id = ANY(${ids}::uuid[])
     ORDER BY c.id
       FOR UPDATE OF c`;
}

/**
 * Exclui as apostilas marcadas numa transação só, cada uma pelas regras da exclusão de uma (ARVORE-50): a lida
 * por algum aluno é recusada como `ja_lida`. A trava das importações do concurso vem primeiro (Q14). Cada
 * excluída grava `conteudos.excluido` com código e subtópico (ARVORE-52).
 */
export async function excluirApostilas(pedido: AcaoEmMassaReq, ator: AtorAuditoria): Promise<ExclusaoApostilasRes> {
  return obterPrisma().$transaction(async (tx) => {
    const { travadas, recusados } = await travarItens(tx, pedido, travarApostilas);
    const resumo: ExclusaoApostilasRes = { excluidas: 0, recusados };
    for (const apostila of travadas) {
      const resultado = await excluirNaTx(tx, apostila.id, { codigo: apostila.codigo, subtopico: apostila.subtopico }, ator);
      if (resultado === 'excluida') resumo.excluidas += 1;
      else resumo.recusados.push({ id: apostila.id, codigo: apostila.codigo, motivo: 'ja_lida' });
    }
    return resumo;
  });
}

/**
 * Move as apostilas marcadas para um subtópico numa transação só (ARVORE-51, Q10): o destino é conferido antes de
 * tudo (ARVORE-47); cada apostila ganha o código `<subtópico>-<TRILHA>` e o vínculo só com o destino, então
 * nenhuma fica sem subtópico (ARVORE-57). A que colidiria com outra apostila do concurso com esse código é
 * recusada como `colide_no_destino`; os itens rodam em ordem, então de duas da mesma trilha só a primeira passa.
 * Cada movida grava `conteudos.movido` com código e subtópico antes e depois (ARVORE-52).
 */
export async function moverApostilas(pedido: MoverReq, ator: AtorAuditoria): Promise<MovimentoRes> {
  return obterPrisma().$transaction(async (tx) => {
    const destino = await lerDestino(tx, pedido.concursoId, pedido.subtopicoId);
    const { travadas, recusados } = await travarItens(tx, pedido, travarApostilas);
    const resumo: MovimentoRes = { movidas: 0, recusados };
    for (const apostila of travadas) {
      const codigo = codigoDaApostila(destino.codigo, apostila.trilha);
      const outra = await tx.conteudos.findFirst({ where: { concurso_id: pedido.concursoId, codigo, id: { not: apostila.id } }, select: { id: true } });
      if (outra) {
        resumo.recusados.push({ id: apostila.id, codigo: apostila.codigo, motivo: 'colide_no_destino' });
        continue;
      }
      await tx.conteudos.update({ where: { id: apostila.id }, data: { codigo, updated_at: new Date() } });
      await tx.conteudo_assuntos.deleteMany({ where: { conteudo_id: apostila.id } });
      await tx.conteudo_assuntos.create({ data: { conteudo_id: apostila.id, assunto_id: destino.id } });
      await registrarAuditoria(tx, {
        atorId: ator.id,
        acao: 'conteudos.movido',
        entidade: 'conteudos',
        entidadeId: apostila.id,
        antes: { codigo: apostila.codigo, subtopico: apostila.subtopico },
        depois: { codigo, subtopico: destino.codigo },
        ip: ator.ip,
      });
      resumo.movidas += 1;
    }
    return resumo;
  });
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
