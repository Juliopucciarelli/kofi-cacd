import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { criarConcursoTeste } from '../../../../../../../teste/arvore';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../../teste/sessao';
import { GET } from './route';

let cookieAdmin: string;
let adminId: string;

function consultar(concursoId: string, cookie: string | null = cookieAdmin) {
  return GET(
    new Request(`http://localhost:3000/api/v1/admin/assuntos/importacoes/ultima?concursoId=${concursoId}`, { headers: cookie ? { cookie } : {} }),
    { params: Promise.resolve({}) },
  );
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie: cookieAdmin, usuarioId: adminId } = await entrarComo('admin', 'admin-ultima-rota@kofi.test'));
});

describe('GET /api/v1/admin/assuntos/importacoes/ultima', () => {
  it('ARVORE-25 devolve a importação em andamento com os pacotes processados do total, e nada para o concurso sem importação', async () => {
    const concurso = await criarConcursoTeste('ULTIMA');
    expect(await (await consultar(concurso)).json()).toEqual({ importacao: null });

    await obterPrisma().importacoes.create({
      data: {
        concurso_id: concurso,
        admin_id: adminId,
        tipo_ativo: 'assuntos',
        arquivo_nome: 'arvore.csv',
        total_linhas: 1200,
        status: 'em_andamento',
        pacotes_total: 3,
        pacotes_processados: 1,
        created_at: new Date('2026-12-02T13:05:00Z'),
      },
    });
    const resposta = await consultar(concurso);
    expect(resposta.status).toBe(200);
    const { importacao } = (await resposta.json()) as { importacao: Record<string, unknown> };
    expect(importacao).toMatchObject({ status: 'em_andamento', criadaEm: '02/12/2026 às 10:05', pacotesProcessados: 1, pacotesTotal: 3 });
  });

  it('ARVORE-22 sem sessão responde 401 e com sessão de aluno responde 403', async () => {
    const concurso = await criarConcursoTeste('ULTIMA22');
    const { cookie: cookieAluno } = await entrarComo('aluno', 'aluno-ultima@kofi.test');
    expect((await consultar(concurso, null)).status).toBe(401);
    expect((await consultar(concurso, cookieAluno)).status).toBe(403);
  });
});
