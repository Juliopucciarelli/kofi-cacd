import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { contarTabelasDaImportacaoDeApostilas, criarApostilas } from '../../../../../teste/conteudos';
import { criarConcursoTeste } from '../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../teste/sessao';
import { DELETE, GET as lerApostila, PATCH } from './[id]/route';
import { POST as confirmar } from './importacoes/route';
import { POST as previa } from './importacoes/previa/route';
import { GET as ultima } from './importacoes/ultima/route';
import { GET as listar, POST as criar } from './route';

type Rota = (pedido: Request, contexto: { params: Promise<Record<string, string>> }) => Promise<Response>;

let concursoId: string;
let apostilaId: string;

/** Cada rota de `api/v1/admin/conteudos/` com um pedido que um Admin faria. */
function chamadas(): [string, Rota, string, string, Record<string, string>, unknown?][] {
  const base = '/api/v1/admin/conteudos';
  const arquivos = [{ nome: 'Apostila_Iniciante_Kofi_S1.md', conteudo: '# Título' }];
  return [
    ['lista', listar, 'GET', `${base}?concursoId=${concursoId}`, {}],
    ['criação', criar, 'POST', base, {}, { concursoId, subtopicoId: apostilaId, trilha: 'iniciante', corpoMd: '# Nova' }],
    ['leitura', lerApostila, 'GET', `${base}/${apostilaId}`, { id: apostilaId }],
    ['edição', PATCH, 'PATCH', `${base}/${apostilaId}`, { id: apostilaId }, { titulo: 'Outro', duracaoMin: 10, status: 'arquivado', corpoMd: '# Outro' }],
    ['exclusão', DELETE, 'DELETE', `${base}/${apostilaId}`, { id: apostilaId }],
    ['prévia', previa, 'POST', `${base}/importacoes/previa`, {}, { concursoId, arquivos }],
    ['confirmação', confirmar, 'POST', `${base}/importacoes`, {}, { concursoId, arquivos }],
    ['última importação', ultima, 'GET', `${base}/importacoes/ultima?concursoId=${concursoId}`, {}],
  ];
}

function chamar(rota: Rota, metodo: string, caminho: string, params: Record<string, string>, corpo: unknown, cookie: string | null) {
  const cabecalhos: Record<string, string> = { ...(cookie ? { cookie } : {}), ...(corpo === undefined ? {} : { 'content-type': 'application/json' }) };
  const pedido = new Request(`http://localhost:3000${caminho}`, { method: metodo, headers: cabecalhos, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  return rota(pedido, { params: Promise.resolve(params) });
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  concursoId = await criarConcursoTeste('ACESSO22');
  await criarApostilas(concursoId, [{ codigo: 'ACESSO22-INICIANTE', titulo: 'Intocada' }]);
  ({ id: apostilaId } = await obterPrisma().conteudos.findFirstOrThrow({ where: { concurso_id: concursoId }, select: { id: true } }));
});

describe('rotas de api/v1/admin/conteudos sem Admin', () => {
  it('CONTEUDO-22 sem sessão respondem 401 e com sessão de aluno respondem 403, em todas as rotas, sem gravar nada', async () => {
    const aluno = await entrarComo('aluno', 'aluno-rotas-conteudos@kofi.test');
    const antes = await contarTabelasDaImportacaoDeApostilas();
    const apostila = await obterPrisma().conteudos.findUniqueOrThrow({ where: { id: apostilaId } });

    for (const [nome, rota, metodo, caminho, params, corpo] of chamadas()) {
      const semSessao = await chamar(rota, metodo, caminho, params, corpo, null);
      expect([semSessao.status, await semSessao.json()], `${nome} sem sessão`).toEqual([401, { erro: expect.objectContaining({ codigo: 'nao_autenticado' }) }]);
      const comAluno = await chamar(rota, metodo, caminho, params, corpo, aluno.cookie);
      expect([comAluno.status, await comAluno.json()], `${nome} com aluno`).toEqual([403, { erro: expect.objectContaining({ codigo: 'sem_permissao' }) }]);
    }

    expect(await contarTabelasDaImportacaoDeApostilas()).toEqual(antes);
    expect(await obterPrisma().conteudos.findUniqueOrThrow({ where: { id: apostilaId } })).toEqual(apostila);
  });
});
