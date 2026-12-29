import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { criarConcursoComFrentes } from '../../../../../teste/conteudos';
import { criarQuestao } from '../../../../../teste/questoes';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../teste/sessao';
import { GET } from './route';

let cookie: string;
let concursoId: string;
let ids: Record<string, string>;

async function listar(filtros: Record<string, string> = {}) {
  const busca = new URLSearchParams({ concursoId, ...filtros });
  const resposta = await GET(new Request(`http://localhost:3000/api/v1/admin/questoes?${busca}`, { headers: { cookie } }), { params: Promise.resolve({}) });
  return { status: resposta.status, texto: await resposta.text() };
}

const codigos = async (filtros: Record<string, string> = {}) => {
  const corpo = JSON.parse((await listar(filtros)).texto);
  return { codigos: corpo.linhas.map(({ codigo }: { codigo: string }) => codigo), total: corpo.total };
};

/** Uma questão do concurso ligada aos subtópicos dados pelo código, o primeiro como principal, com um comentário. */
function questao(codigo: string, { subtopicos, ...dados }: { subtopicos: string[] } & Parameters<typeof criarQuestao>[3]) {
  return criarQuestao(concursoId, codigo, subtopicos.map((subtopico) => ids[subtopico] ?? ''), { comentario: 'COMENTARIO-SIGILOSO', ...dados });
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie } = await entrarComo('admin', 'admin-lista-questoes@kofi.test'));
  ({ concursoId, ids } = await criarConcursoComFrentes('LISTQ', { DI: ['DI-1.A', 'DI-1.B'], HB: ['HB-1.A'] }));
  await questao('Q-003', { subtopicos: ['HB-1.A', 'DI-1.A'], tipo: 'multipla_escolha', ano: 2021, enunciado: 'Sobre a política externa do Império' });
  await questao('Q-001', { subtopicos: ['DI-1.A'], ano: 2019, enunciado: 'Tratado de Tordesilhas' });
  await questao('Q-002', { subtopicos: ['DI-1.B'], tipo: 'discursiva', ativo: false, enunciado: 'Redija sobre a ONU' });
  // 52 questões a mais para a paginação de 50.
  for (let n = 10; n < 62; n += 1) await questao(`Z-${n}`, { subtopicos: ['HB-1.A'] });
});

describe('GET /api/v1/admin/questoes', () => {
  it('ARVORE-40 devolve 50 por página em ordem de código com código, tipo, subtópico principal, ano e situação, sem enunciado nem gabarito nem comentário', async () => {
    const { status, texto } = await listar();
    const corpo = JSON.parse(texto);
    expect(status).toBe(200);
    expect([corpo.total, corpo.pagina, corpo.totalPaginas, corpo.linhas.length]).toEqual([55, 1, 2, 50]);
    expect(corpo.linhas.slice(0, 3)).toEqual([
      { id: expect.any(String), codigo: 'Q-001', tipo: 'certo_errado', subtopico: 'DI-1.A', ano: 2019, ativa: true },
      { id: expect.any(String), codigo: 'Q-002', tipo: 'discursiva', subtopico: 'DI-1.B', ano: null, ativa: false },
      { id: expect.any(String), codigo: 'Q-003', tipo: 'multipla_escolha', subtopico: 'HB-1.A', ano: 2021, ativa: true },
    ]);
    expect(texto).not.toContain('Enunciado');
    expect(texto).not.toContain('Tordesilhas');
    expect(texto).not.toContain('COMENTARIO-SIGILOSO');
    expect(texto).not.toContain('gabarito');
    expect(texto).not.toContain('Padrão');

    const segunda = JSON.parse((await listar({ pagina: '2' })).texto);
    expect([segunda.pagina, segunda.linhas.length, segunda.linhas[0].codigo]).toEqual([2, 5, 'Z-57']);
  });

  it('ARVORE-40 filtra no servidor pela busca no código ou no enunciado sem acento, pela frente do subtópico principal, pelo tipo e pela situação', async () => {
    expect(await codigos({ q: 'politica externa' })).toEqual({ codigos: ['Q-003'], total: 1 });
    expect(await codigos({ q: 'q-00' })).toEqual({ codigos: ['Q-001', 'Q-002', 'Q-003'], total: 3 });
    // A Q-003 tem DI-1.A como secundário: a frente vale pelo principal.
    expect(await codigos({ frente: ids.DI ?? '' })).toEqual({ codigos: ['Q-001', 'Q-002'], total: 2 });
    expect(await codigos({ tipo: 'discursiva' })).toEqual({ codigos: ['Q-002'], total: 1 });
    expect(await codigos({ situacao: 'inativa' })).toEqual({ codigos: ['Q-002'], total: 1 });
    expect(await codigos({ frente: ids.DI ?? '', situacao: 'ativa' })).toEqual({ codigos: ['Q-001'], total: 1 });
  });

  it('ARVORE-41 sem questão que atenda aos filtros, devolve a lista vazia com total 0', async () => {
    expect(await codigos({ q: 'nada disso existe' })).toEqual({ codigos: [], total: 0 });
  });
});
