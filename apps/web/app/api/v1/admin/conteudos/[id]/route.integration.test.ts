import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { criarApostilas } from '../../../../../../teste/conteudos';
import { criarConcursoTeste } from '../../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../teste/sessao';
import { GET, PATCH } from './route';

let cookie: string;

const caminho = (id: string) => `http://localhost:3000/api/v1/admin/conteudos/${id}`;

function editar(id: string, corpo: unknown) {
  return PATCH(new Request(caminho(id), { method: 'PATCH', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(corpo) }), {
    params: Promise.resolve({ id }),
  });
}

/** Uma apostila publicada, versão 1, 90 minutos, com o Markdown "# Original"; devolve o id. */
async function apostila(sigla: string): Promise<string> {
  const concursoId = await criarConcursoTeste(sigla);
  await criarApostilas(concursoId, [{ codigo: `${sigla}-INICIANTE`, titulo: 'Original' }]);
  const { id } = await obterPrisma().conteudos.findFirstOrThrow({ where: { concurso_id: concursoId }, select: { id: true } });
  return id;
}

const gravada = (id: string) =>
  obterPrisma().conteudos.findUniqueOrThrow({ where: { id }, select: { titulo: true, duracao_estimada_min: true, status: true, corpo_md: true, versao: true, codigo: true, trilha: true } });

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie } = await entrarComo('admin', 'admin-edita-apostila@kofi.test'));
});

describe('PATCH /api/v1/admin/conteudos/[id]', () => {
  it('CONTEUDO-19 grava título, duração, status e Markdown informados, soma 1 à versão e não recalcula a duração nem muda código e trilha', async () => {
    const id = await apostila('EDIT19');
    const resposta = await editar(id, { titulo: 'Novo título', duracaoMin: 7, status: 'arquivado', corpoMd: `sem linha de título\n\n${'palavra '.repeat(5000)}` });
    expect(resposta.status).toBe(200);
    expect(await gravada(id)).toEqual({
      titulo: 'Novo título',
      duracao_estimada_min: 7,
      status: 'arquivado',
      corpo_md: `sem linha de título\n\n${'palavra '.repeat(5000)}`,
      versao: 2,
      codigo: 'EDIT19-INICIANTE',
      trilha: 'iniciante',
    });
  });

  it('CONTEUDO-19 com o Markdown igual, grava o resto e a versão não muda', async () => {
    const id = await apostila('EDIT19B');
    const { corpo_md } = await gravada(id);
    expect((await editar(id, { titulo: 'Outro', duracaoMin: 999, status: 'rascunho', corpoMd: corpo_md })).status).toBe(200);
    expect(await gravada(id)).toMatchObject({ titulo: 'Outro', duracao_estimada_min: 999, status: 'rascunho', versao: 1 });
  });

  it('CONTEUDO-19 recusa o Markdown com o caractere nulo e o corrompido com as mensagens, o título vazio e a duração fora da faixa, sem gravar nada', async () => {
    const id = await apostila('EDIT19R');
    const antes = await gravada(id);
    const valido = { titulo: 'Novo', duracaoMin: 30, status: 'publicado', corpoMd: '# Novo\n' };

    const nulo = await editar(id, { ...valido, corpoMd: '# Novo\n\u0000' });
    expect([nulo.status, await nulo.json()]).toEqual([400, { erro: { codigo: 'apostila_caractere_nulo', mensagem: 'Caractere nulo no texto' } }]);
    const corrompido = await editar(id, { ...valido, corpoMd: '# Novo\n\uFFFD' });
    expect([corrompido.status, await corrompido.json()]).toEqual([400, { erro: { codigo: 'apostila_fora_utf8', mensagem: 'Arquivo fora do UTF-8' } }]);
    for (const invalido of [{ titulo: '' }, { titulo: '   ' }, { duracaoMin: 4 }, { duracaoMin: 1000 }, { duracaoMin: 7.5 }, { status: 'apagado' }]) {
      expect((await editar(id, { ...valido, ...invalido })).status).toBe(400);
    }
    expect(await gravada(id)).toEqual(antes);
    // O título não tem limite de tamanho (Q18).
    expect((await editar(id, { ...valido, titulo: 'é'.repeat(3000) })).status).toBe(200);
    expect((await gravada(id)).titulo).toBe('é'.repeat(3000));
  });

  it('CONTEUDO-19 a apostila que não existe dá 404, e o GET devolve a apostila com o Markdown e o subtópico', async () => {
    expect((await editar('01900000-0000-7000-8000-00000000dead', { titulo: 'X', duracaoMin: 5, status: 'publicado', corpoMd: 'x' })).status).toBe(404);
    expect((await editar('nao-e-uuid', { titulo: 'X', duracaoMin: 5, status: 'publicado', corpoMd: 'x' })).status).toBe(404);

    const id = await apostila('EDIT19G');
    const resposta = await GET(new Request(caminho(id), { headers: { cookie } }), { params: Promise.resolve({ id }) });
    expect(await resposta.json()).toMatchObject({ id, codigo: 'EDIT19G-INICIANTE', titulo: 'Original', corpoMd: '# Original\n', versao: 1 });
  });
});
