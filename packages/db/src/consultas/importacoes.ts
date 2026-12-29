import { type AcaoAuditoria, type AnaliseRaioX, type ArquivoRecusado, gerarId, type LinhaRecusada, pacotesDaImportacao } from '@kofi/core';
import { obterPrisma } from '../cliente.js';
import type { Prisma } from '../gerado/prisma/client.js';
import { registrarAuditoria } from './auditoria.js';
import { gravarAssuntosEmPacote, idsDosAssuntos } from './raiox.js';
import { travarImportacoesDoConcurso } from './travas.js';

/** O tipo gravado em `importacoes.tipo_ativo`: a tabela que a importação grava (Raio X em `assuntos`, apostilas em `conteudos`). */
export type TipoImportacao = 'assuntos' | 'questoes' | 'conteudos';

/** As ações de auditoria de cada tipo de importação (ARVORE-23, IMPQ-23, CONTEUDO-23). */
const ACOES_DO_TIPO = {
  assuntos: { iniciada: 'assuntos.importacao_iniciada', concluida: 'assuntos.importacao_concluida', falhou: 'assuntos.importacao_falhou' },
  questoes: { iniciada: 'questoes.importacao_iniciada', concluida: 'questoes.importacao_concluida', falhou: 'questoes.importacao_falhou' },
  conteudos: { iniciada: 'conteudos.importacao_iniciada', concluida: 'conteudos.importacao_concluida', falhou: 'conteudos.importacao_falhou' },
} as const satisfies Record<TipoImportacao, Record<'iniciada' | 'concluida' | 'falhou', AcaoAuditoria>>;

const tipoDaLinha = (tipoAtivo: string): TipoImportacao => (tipoAtivo === 'questoes' || tipoAtivo === 'conteudos' ? tipoAtivo : 'assuntos');

/** Uma recusa guardada: a linha do CSV (Raio X e questões) ou o arquivo .md (apostilas). */
type Recusa = LinhaRecusada | ArquivoRecusado;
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
  const linha = await tx.importacoes.findUnique({ where: { id }, select: { status: true, admin_id: true, concurso_id: true, tipo_ativo: true } });
  if (linha?.status !== 'em_andamento') return;
  await tx.importacoes.update({ where: { id }, data: { status: 'falhou', finalizado_em: new Date() } });
  await registrarAuditoria(tx, {
    atorId: linha.admin_id,
    acao: ACOES_DO_TIPO[tipoDaLinha(linha.tipo_ativo)].falhou,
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
  /** Sem tipo, a importação é do Raio X. */
  tipo?: TipoImportacao;
}): Promise<string | null> {
  const tipo = dados.tipo ?? 'assuntos';
  return obterPrisma().$transaction(async (tx) => {
    const presas = await tx.importacoes.findMany({
      where: { concurso_id: dados.concursoId, tipo_ativo: tipo, status: 'em_andamento', created_at: { lt: new Date(Date.now() - PRESA_APOS_MS) } },
      select: { id: true },
    });
    for (const presa of presas) await falharNaTx(tx, presa.id);

    const [criada] = await tx.$queryRaw<{ id: string }[]>`
      INSERT INTO importacoes (id, concurso_id, admin_id, tipo_ativo, arquivo_nome, conteudo, total_linhas, status)
      VALUES (${gerarId()}::uuid, ${dados.concursoId}::uuid, ${dados.adminId}::uuid, ${tipo}, ${dados.arquivoNome}, ${dados.conteudo}, ${dados.totalLinhas}, 'em_andamento')
      ON CONFLICT (concurso_id, tipo_ativo) WHERE status = 'em_andamento' DO NOTHING
      RETURNING id::text AS id`;
    if (!criada) return null;
    await registrarAuditoria(tx, {
      atorId: dados.adminId,
      acao: ACOES_DO_TIPO[tipo].iniciada,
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
  recusadas: Recusa[];
}

/** A última importação do tipo no concurso, para a tela, sem o conteúdo do arquivo (ARVORE-25, ARVORE-26, IMPQ-18, IMPQ-19, IMPQ-30). */
export async function ultimaImportacao(concursoId: string, tipo: TipoImportacao): Promise<ResumoImportacao | null> {
  const linha = await obterPrisma().importacoes.findFirst({
    where: { concurso_id: concursoId, tipo_ativo: tipo },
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
    // Gravado por `concluirImportacao` com as recusas da própria importação.
    recusadas: linha.log_erros_json as unknown as ResumoImportacao['recusadas'],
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

interface ContagensImportacao {
  criados: number;
  alterados: number;
  mantidos: number;
  recusados: number;
}

/**
 * Fecha a importação dentro da transação das linhas: contagens, recusadas, "concluída" e a auditoria
 * saem juntas com as linhas (ARVORE-04, ARVORE-07, ARVORE-23, IMPQ-04, IMPQ-07).
 */
async function concluirImportacao(
  tx: Prisma.TransactionClient,
  { id, tipo, contagens, recusadas }: { id: string; tipo: TipoImportacao; contagens: ContagensImportacao; recusadas: readonly Recusa[] },
): Promise<void> {
  const { count } = await tx.importacoes.updateMany({
    where: { id, status: 'em_andamento' },
    data: {
      status: 'concluida',
      finalizado_em: new Date(),
      linhas_inseridas: contagens.criados,
      linhas_atualizadas: contagens.alterados,
      linhas_mantidas: contagens.mantidos,
      linhas_erro: contagens.recusados,
      log_erros_json: recusadas.map((recusa) => ({ ...recusa })),
    },
  });
  // Outra mão tirou a importação de "em andamento": nada desta tentativa fica gravado.
  if (count === 0) throw new Error(`importação ${id} não está mais em andamento`);
  const { admin_id: atorId, concurso_id: concursoId } = await tx.importacoes.findUniqueOrThrow({ where: { id }, select: { admin_id: true, concurso_id: true } });
  await registrarAuditoria(tx, {
    atorId,
    acao: ACOES_DO_TIPO[tipo].concluida,
    entidade: 'importacoes',
    entidadeId: id,
    antes: null,
    depois: { concursoId, ...contagens },
    ip: null,
  });
}

/**
 * O erro de uma gravação sem o conteúdo gravado (IMPQ-30, CONTEUDO-13): as mensagens desta camada (subtópico
 * que sumiu, importação fora de andamento) passam como estão; o erro do banco vira só o código dele. O
 * original fica de fora de propósito: o Sentry enviaria a `cause` com o meta do Prisma, que traz os valores.
 */
export function erroSemConteudo(erro: unknown, oQue: string): Error {
  if (erro instanceof Error && erro.constructor === Error) return erro;
  const codigo = (erro as { code?: unknown }).code;
  return new Error(`gravação ${oQue} falhou (${typeof codigo === 'string' ? codigo : 'sem código'})`);
}

/** O que uma importação grava, já analisado: os pacotes, as contagens e as recusadas. */
export interface GravacaoImportacao<T> {
  importacao: { id: string; concursoId: string };
  tipo: TipoImportacao;
  pacotes: readonly (readonly T[])[];
  /** As contagens já analisadas, ou uma função lida no fechamento, quando cada item é classificado ao ser gravado (apostilas). */
  contagens: ContagensImportacao | (() => ContagensImportacao);
  recusadas: readonly Recusa[];
  /** Lê, dentro da transação e depois da trava, o que a gravação precisa, e devolve quem grava cada pacote. */
  abrirGravacao: (tx: Prisma.TransactionClient) => Promise<(pacote: readonly T[]) => Promise<void>>;
  /** Depois dos pacotes e antes do fechamento, na mesma transação: a auditoria dos gabaritos trocados (IMPQ-24). */
  antesDeConcluir?: (tx: Prisma.TransactionClient) => Promise<void>;
  /** O avanço de cada pacote, gravado fora da transação. */
  aoAvancar: (pacotesProcessados: number) => Promise<void>;
}

/**
 * Grava a análise numa transação só: os pacotes e o fechamento da importação. Tudo ou nada (ARVORE-16,
 * IMPQ-16); o avanço de cada pacote é avisado a `aoAvancar`, que grava fora dela.
 *
 * Duas importações do mesmo concurso passam uma de cada vez, do Raio X ou de questões, e duas execuções
 * da mesma importação também (ARVORE-20, IMPQ-20): a trava é consultiva e por concurso
 * (`pg_advisory_xact_lock`), não da linha, porque `aoAvancar` atualiza a linha da importação por outra
 * conexão. A segunda execução, ao entrar, já encontra a importação fora de "em andamento" e não grava nada.
 */
export async function gravarImportacao<T>(gravacao: GravacaoImportacao<T>): Promise<void> {
  const { importacao } = gravacao;
  await obterPrisma().$transaction(
    async (tx) => {
      await travarImportacoesDoConcurso(tx, importacao.concursoId);
      const atual = await tx.importacoes.findUnique({ where: { id: importacao.id }, select: { status: true } });
      if (atual?.status !== 'em_andamento') return;
      const gravarPacote = await gravacao.abrirGravacao(tx);
      for (const [indice, pacote] of gravacao.pacotes.entries()) {
        await gravarPacote(pacote);
        await gravacao.aoAvancar(indice + 1);
      }
      await gravacao.antesDeConcluir?.(tx);
      const contagens = typeof gravacao.contagens === 'function' ? gravacao.contagens() : gravacao.contagens;
      await concluirImportacao(tx, { id: importacao.id, tipo: gravacao.tipo, contagens, recusadas: gravacao.recusadas });
    },
    { timeout: TEMPO_TRANSACAO_MS, maxWait: TEMPO_TRANSACAO_MS },
  );
}

/** A importação do Raio X: os assuntos nível por nível, o pai antes do filho (ARVORE-04 a ARVORE-07). */
export async function gravarImportacaoRaioX(
  importacao: { id: string; concursoId: string },
  analise: AnaliseRaioX,
  aoAvancar: (pacotesProcessados: number) => Promise<void>,
): Promise<void> {
  await gravarImportacao({
    importacao,
    tipo: 'assuntos',
    pacotes: pacotesDaImportacao(analise),
    contagens: { criados: analise.novos.length, alterados: analise.alterados.length, mantidos: analise.iguais, recusados: analise.recusadas.length },
    recusadas: analise.recusadas,
    abrirGravacao: async (tx) => {
      const ids = await idsDosAssuntos(tx, importacao.concursoId);
      return (pacote) => gravarAssuntosEmPacote(tx, importacao.concursoId, pacote, ids);
    },
    aoAvancar,
  });
}
