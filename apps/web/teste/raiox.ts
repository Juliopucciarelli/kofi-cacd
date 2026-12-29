import { obterPrisma } from '@kofi/db';
import { csvDaCarga } from './csv';

const COLUNAS = ['codigo', 'pai_codigo', 'nivel_arvore', 'ordem', 'nome', 'faixa_incidencia_ref'] as const;

type LinhaTeste = Partial<Record<(typeof COLUNAS)[number], string>> & Record<string, string>;

/** CSV no formato do arquivo da carga (BOM, tudo entre aspas, CRLF) com as linhas dadas. */
export function csvRaioX(linhas: LinhaTeste[]): string {
  return csvDaCarga(COLUNAS, linhas);
}

/** Uma frente, um item e um subtópico de faixa A, com o prefixo dado nos códigos. */
export function raioXMinimo(prefixo: string): LinhaTeste[] {
  const comum = { ordem: '1', escopo_fase: '1a_fase_tps' };
  return [
    { ...comum, codigo: prefixo, pai_codigo: '', nivel_arvore: '1', nome: `Frente ${prefixo}`, faixa_incidencia_ref: '' },
    { ...comum, codigo: `${prefixo}.1`, pai_codigo: prefixo, nivel_arvore: '2', nome: `Item ${prefixo}.1`, faixa_incidencia_ref: '' },
    { ...comum, codigo: `${prefixo}.1.1`, pai_codigo: `${prefixo}.1`, nivel_arvore: '3', nome: `Subtópico ${prefixo}.1.1`, faixa_incidencia_ref: 'A' },
  ];
}

/** Concurso só do teste, em rascunho. */
export async function criarConcursoTeste(sigla: string): Promise<string> {
  const concurso = await obterPrisma().concursos.create({ data: { sigla, nome: `Concurso ${sigla}` }, select: { id: true } });
  return concurso.id;
}

type Rota = (requisicao: Request, contexto: { params: Promise<Record<string, string>> }) => Promise<Response>;

/** POST com corpo JSON numa rota; devolve o status e o corpo da resposta já lido. */
export async function postarELer(rota: Rota, caminho: string, corpo: unknown, cookie: string | null): Promise<{ status: number; corpo: Awaited<ReturnType<Response['json']>> }> {
  const resposta = await postarNaRota(rota, caminho, corpo, cookie);
  return { status: resposta.status, corpo: await resposta.json() };
}

/** POST com corpo JSON numa rota da importação; `cookie` nulo chama sem sessão. */
export function postarNaRota(rota: Rota, caminho: string, corpo: unknown, cookie: string | null): Promise<Response> {
  return rota(
    new Request(`http://localhost:3000${caminho}`, {
      method: 'POST',
      headers: { ...(cookie ? { cookie } : {}), 'content-type': 'application/json' },
      body: JSON.stringify(corpo),
    }),
    { params: Promise.resolve({}) },
  );
}

/** Quantas linhas há nas tabelas que a importação poderia tocar. */
export async function contarTabelasDaImportacao() {
  const prisma = obterPrisma();
  const [assuntos, importacoes, auditoria] = await Promise.all([prisma.assuntos.count(), prisma.importacoes.count(), prisma.auditoria.count()]);
  return { assuntos, importacoes, auditoria };
}
