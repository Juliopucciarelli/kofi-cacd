import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { criarApostilas } from '../../../../../teste/conteudos';
import { criarConcursoTeste } from '../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../teste/sessao';
import { GET } from './route';

let cookie: string;

type Lista = { linhas: { codigo: string; titulo: string; trilha: string; status: string; duracaoMin: number; versao: number }[]; pagina: number; totalPaginas: number; total: number };

async function listar(busca: Record<string, string>): Promise<Lista> {
  const resposta = await GET(new Request(`http://localhost:3000/api/v1/admin/conteudos?${new URLSearchParams(busca)}`, { headers: { cookie } }), {
    params: Promise.resolve({}),
  });
  expect(resposta.status).toBe(200);
  return (await resposta.json()) as Lista;
}

const codigos = (lista: Lista) => lista.linhas.map(({ codigo }) => codigo);

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie } = await entrarComo('admin', 'admin-lista-apostilas@kofi.test'));
});

describe('GET /api/v1/admin/conteudos', () => {
  it('CONTEUDO-16 lista as apostilas do concurso em ordem de código, 50 por página, com código, título, trilha, status, duração e versão', async () => {
    const concursoId = await criarConcursoTeste('LISTA16');
    const outro = await criarConcursoTeste('LISTA16B');
    const apostilas = Array.from({ length: 53 }, (_, indice) => ({ codigo: `S${String(53 - indice).padStart(2, '0')}-INICIANTE` }));
    await criarApostilas(concursoId, apostilas);
    await criarApostilas(outro, [{ codigo: 'OUTRO-INICIANTE' }]);

    const primeira = await listar({ concursoId });
    expect([primeira.total, primeira.pagina, primeira.totalPaginas, primeira.linhas.length]).toEqual([53, 1, 2, 50]);
    expect(primeira.linhas[0]).toEqual({ id: expect.any(String), codigo: 'S01-INICIANTE', titulo: 'Apostila S01-INICIANTE', trilha: 'iniciante', status: 'publicado', duracaoMin: 90, versao: 1 });
    expect(codigos(primeira)).toEqual([...codigos(primeira)].sort());

    const segunda = await listar({ concursoId, pagina: '2' });
    expect(codigos(segunda)).toEqual(['S51-INICIANTE', 'S52-INICIANTE', 'S53-INICIANTE']);
    // Página além da última mostra a última.
    expect(codigos(await listar({ concursoId, pagina: '9' }))).toEqual(codigos(segunda));
  });

  it('CONTEUDO-16 sem nenhuma apostila no concurso, a lista vem vazia', async () => {
    const concursoId = await criarConcursoTeste('LISTA16V');
    expect(await listar({ concursoId })).toEqual({ linhas: [], pagina: 1, totalPaginas: 1, total: 0 });
  });

  it('CONTEUDO-17 trilha, status e busca juntos listam só as que atendem a todos, e o total conta o mesmo', async () => {
    const concursoId = await criarConcursoTeste('LISTA17');
    await criarApostilas(concursoId, [
      { codigo: 'DI-1.A-INICIANTE', titulo: 'Diplomacia e Itamaraty', trilha: 'iniciante', status: 'publicado' },
      { codigo: 'DI-1.A-AVANCADO', titulo: 'Diplomacia e Itamaraty', trilha: 'avancado', status: 'publicado' },
      { codigo: 'DI-1.B-AVANCADO', titulo: 'Diplomacia multilateral', trilha: 'avancado', status: 'rascunho' },
      { codigo: 'HB-2.A-AVANCADO', titulo: 'História do Brasil', trilha: 'avancado', status: 'publicado' },
    ]);

    expect(codigos(await listar({ concursoId, trilha: 'avancado' }))).toEqual(['DI-1.A-AVANCADO', 'DI-1.B-AVANCADO', 'HB-2.A-AVANCADO']);
    expect(codigos(await listar({ concursoId, status: 'rascunho' }))).toEqual(['DI-1.B-AVANCADO']);
    const juntos = await listar({ concursoId, trilha: 'avancado', status: 'publicado', q: 'diplomacia' });
    expect([codigos(juntos), juntos.total]).toEqual([['DI-1.A-AVANCADO'], 1]);
  });

  it('CONTEUDO-17 a busca acha trecho do código ou do título sem diferença de maiúsculas e acentos, e % e _ valem como letras', async () => {
    const concursoId = await criarConcursoTeste('LISTA17B');
    await criarApostilas(concursoId, [
      { codigo: 'HB-2.A-INICIANTE', titulo: 'História da Diplomação' },
      { codigo: 'PI-3.C-INICIANTE', titulo: 'Política Internacional' },
      { codigo: 'EC_1-INICIANTE', titulo: 'Economia a 100%' },
      { codigo: 'EC-2-INICIANTE', titulo: 'Economia a 1000' },
    ]);

    expect(codigos(await listar({ concursoId, q: 'DIPLOMACAO' }))).toEqual(['HB-2.A-INICIANTE']);
    expect(codigos(await listar({ concursoId, q: 'pólitica' }))).toEqual(['PI-3.C-INICIANTE']);
    expect(codigos(await listar({ concursoId, q: 'pi-3.c' }))).toEqual(['PI-3.C-INICIANTE']);
    expect(codigos(await listar({ concursoId, q: '100%' }))).toEqual(['EC_1-INICIANTE']);
    expect(codigos(await listar({ concursoId, q: 'EC_' }))).toEqual(['EC_1-INICIANTE']);
    expect((await listar({ concursoId, q: 'nada disso' })).total).toBe(0);
  });
});
