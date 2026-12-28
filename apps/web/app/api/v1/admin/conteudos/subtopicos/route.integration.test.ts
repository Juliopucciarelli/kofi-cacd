import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { paginaNovaApostila } from '../../../../../../servidor/conteudos/apostilas';
import { criarConcursoComFrentes } from '../../../../../../teste/conteudos';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../teste/sessao';
import { POST as criarApostila } from '../route';
import { GET } from './route';

const numerados = (prefixo: string, quantos: number) => Array.from({ length: quantos }, (_, i) => `${prefixo}.${String(i + 1).padStart(2, '0')}`);

let admin: string;
let concursoId: string;
let ids: Record<string, string>;

async function sugestoes(busca: Record<string, string>, cookie: string | null = admin) {
  const url = `http://localhost:3000/api/v1/admin/conteudos/subtopicos?${new URLSearchParams(busca)}`;
  const resposta = await GET(new Request(url, { headers: cookie ? { cookie } : {} }), { params: Promise.resolve({}) });
  return { status: resposta.status, corpo: (await resposta.json()) as { itens?: { id: string; codigo: string; nome: string; frenteId: string }[] } };
}

const codigos = async (busca: Record<string, string>) => (await sugestoes(busca)).corpo.itens?.map(({ codigo }) => codigo);

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie: admin } = await entrarComo('admin', 'admin-subtopicos@kofi.test'));
  ({ concursoId, ids } = await criarConcursoComFrentes('SUGERE', { DI: numerados('DI-1', 18), HB: numerados('HB-1', 12) }));
});

describe('GET /api/v1/admin/conteudos/subtopicos', () => {
  it('ADMIMP-11 sem texto, os 20 primeiros subtópicos do concurso em ordem de código, com a frente de cada um', async () => {
    const { status, corpo } = await sugestoes({ concursoId });
    expect(status).toBe(200);
    expect(corpo.itens?.map(({ codigo }) => codigo)).toEqual([...numerados('DI-1', 18), 'HB-1.01', 'HB-1.02']);
    expect(corpo.itens?.[0]).toEqual({ id: ids['DI-1.01'], codigo: 'DI-1.01', nome: 'Subtópico DI-1.01', frenteId: ids.DI });
    expect(corpo.itens?.at(-1)?.frenteId).toBe(ids.HB);
  });

  it('ADMIMP-11 só os da frente escolhida e só os que têm o texto no código ou no nome, sem diferença de maiúsculas e acentos', async () => {
    expect(await codigos({ concursoId, frenteId: ids.HB ?? '' })).toEqual(numerados('HB-1', 12));
    expect(await codigos({ concursoId, q: 'hb-1.1' })).toEqual(['HB-1.10', 'HB-1.11', 'HB-1.12']);
    expect(await codigos({ concursoId, q: 'SUBTOPICO DI-1.07' })).toEqual(['DI-1.07']);
    expect(await codigos({ concursoId, frenteId: ids.DI ?? '', q: 'hb-1' })).toEqual([]);
  });

  it('ADMIMP-12 a apostila criada com a sugestão escolhida fica ligada a ela; um item (nível 2) ou um subtópico de outro concurso não é aceito', async () => {
    const [escolhida] = (await sugestoes({ concursoId, q: 'HB-1.05' })).corpo.itens ?? [];
    const criar = async (subtopicoId: string) => {
      const corpo = JSON.stringify({ concursoId, subtopicoId, trilha: 'iniciante', corpoMd: '# Escolhida\n' });
      const pedido = new Request('http://localhost:3000/api/v1/admin/conteudos', { method: 'POST', headers: { cookie: admin, 'content-type': 'application/json' }, body: corpo });
      return criarApostila(pedido, { params: Promise.resolve({}) });
    };

    const criada = await criar(escolhida?.id ?? '');
    expect(criada.status).toBe(200);
    const { id } = (await criada.json()) as { id: string };
    expect(await obterPrisma().conteudo_assuntos.findMany({ where: { conteudo_id: id }, select: { assunto_id: true } })).toEqual([{ assunto_id: ids['HB-1.05'] }]);

    const item = await obterPrisma().assuntos.findFirstOrThrow({ where: { concurso_id: concursoId, codigo: 'HB.1' }, select: { id: true } });
    const { ids: deOutro } = await criarConcursoComFrentes('SUGERE2', { PI: ['PI-1.01'] });
    expect([(await criar(item.id)).status, (await criar(deOutro['PI-1.01'] ?? '')).status]).toEqual([404, 404]);
  });

  it('ADMIMP-10 a "Nova apostila" traz as frentes do concurso (nível 1) em ordem de código', async () => {
    const { concursoId: fora } = await criarConcursoComFrentes('SUGERE3', { PI: ['PI-1.01'], CH: ['CH-1.01'], EC: [] });
    const { frentes } = await paginaNovaApostila(fora);
    expect(frentes.map(({ codigo, nome }) => `${codigo} · ${nome}`)).toEqual(['CH · Frente CH', 'EC · Frente EC', 'PI · Frente PI']);
  });

  it('ADMIMP-14 sem sessão responde 401 e com sessão de aluno 403, sem nenhum subtópico na resposta', async () => {
    const aluno = await entrarComo('aluno', 'aluno-subtopicos@kofi.test');
    const [semSessao, comAluno] = [await sugestoes({ concursoId }, null), await sugestoes({ concursoId }, aluno.cookie)];
    expect([semSessao.status, semSessao.corpo]).toEqual([401, { erro: expect.objectContaining({ codigo: 'nao_autenticado' }) }]);
    expect([comAluno.status, comAluno.corpo]).toEqual([403, { erro: expect.objectContaining({ codigo: 'sem_permissao' }) }]);
  });
});
