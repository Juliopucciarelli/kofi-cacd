import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { listarAuditoriaDaTela } from '../../../../../../servidor/admins/listar-auditoria';
import { criarConcursoComFrentes } from '../../../../../../teste/conteudos';
import { criarQuestao } from '../../../../../../teste/questoes';
import { postarNaRota } from '../../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../teste/sessao';
import { POST } from './route';

let cookie: string;
let adminId: string;

async function mover(concursoId: string, ids: string[], subtopicoId: string) {
  const resposta = await postarNaRota(POST, '/api/v1/admin/questoes/movimentos', { concursoId, ids, subtopicoId }, cookie);
  return { status: resposta.status, corpo: await resposta.json() };
}

/** Os vínculos de cada questão, pelo código do subtópico, o principal marcado com `*`. */
async function vinculosDe(ids: readonly string[]) {
  const linhas = await obterPrisma().questao_assuntos.findMany({
    where: { questao_id: { in: [...ids] } },
    select: { questao_id: true, principal: true, assuntos: { select: { codigo: true } } },
  });
  return ids.map((id) =>
    linhas
      .filter(({ questao_id }) => questao_id === id)
      .map(({ principal, assuntos }) => `${assuntos.codigo}${principal ? '*' : ''}`)
      .sort(),
  );
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie, usuarioId: adminId } = await entrarComo('admin', 'admin-move-questoes@kofi.test'));
});

describe('POST /api/v1/admin/questoes/movimentos', () => {
  it('ARVORE-46 troca todos os subtópicos de cada questão marcada pelo escolhido, como principal, e conta as movidas', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('MVQ46', { DI: ['MVQ46-1.A', 'MVQ46-1.B'], HB: ['MVQ46-2.C'] });
    const [a, b, c] = [ids['MVQ46-1.A'] ?? '', ids['MVQ46-1.B'] ?? '', ids['MVQ46-2.C'] ?? ''];
    const duas = await criarQuestao(concursoId, 'MVQ46-DUAS', [a, b]);
    const uma = await criarQuestao(concursoId, 'MVQ46-UMA', [b]);
    const fora = await criarQuestao(concursoId, 'MVQ46-FORA', [a]);

    const { status, corpo } = await mover(concursoId, [duas, uma], c);

    expect([status, corpo]).toEqual([200, { movidas: 2, recusados: [] }]);
    expect(await vinculosDe([duas, uma, fora])).toEqual([['MVQ46-2.C*'], ['MVQ46-2.C*'], ['MVQ46-1.A*']]);
  });

  it('ARVORE-47 com destino que não é subtópico do concurso responde 400 (entrada_invalida) e não move nada', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('MVQ47', { DI: ['MVQ47-1.A'] });
    const { ids: deOutro } = await criarConcursoComFrentes('MVQ47X', { DI: ['MVQ47X-1.A'] });
    const questao = await criarQuestao(concursoId, 'MVQ47-Q', [ids['MVQ47-1.A'] ?? '']);
    const item = await obterPrisma().assuntos.findFirstOrThrow({ where: { concurso_id: concursoId, codigo: 'DI.1' }, select: { id: true } });

    for (const destino of [ids.DI ?? '', item.id, deOutro['MVQ47X-1.A'] ?? '']) {
      const { status, corpo } = await mover(concursoId, [questao], destino);
      expect([status, corpo.erro.codigo]).toEqual([400, 'entrada_invalida']);
    }
    expect(await vinculosDe([questao])).toEqual([['MVQ47-1.A*']]);
    expect(await obterPrisma().auditoria.count({ where: { entidade_id: questao } })).toBe(0);
  });

  it('ARVORE-48 cada questão movida grava uma linha em nome do Admin com os subtópicos antes e depois, mostrada como "Questão movida"', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('MVQ48', { DI: ['MVQ48-1.A', 'MVQ48-1.B'] });
    const [a, b] = [ids['MVQ48-1.A'] ?? '', ids['MVQ48-1.B'] ?? ''];
    const saindo = await criarQuestao(concursoId, 'MVQ48-SAI', [a]);
    const jaNoDestino = await criarQuestao(concursoId, 'MVQ48-FICA', [b]);

    expect((await mover(concursoId, [saindo, jaNoDestino], b)).corpo).toEqual({ movidas: 2, recusados: [] });

    const linhas = await obterPrisma().auditoria.findMany({
      where: { entidade_id: { in: [saindo, jaNoDestino] } },
      select: { acao: true, ator_id: true, entidade: true, entidade_id: true, antes_json: true, depois_json: true },
    });
    const retrato = (codigo: string, subtopico: string) => ({ codigo, subtopicos: [subtopico], ativa: true });
    expect(new Map(linhas.map(({ entidade_id, ...linha }) => [entidade_id, linha]))).toEqual(
      new Map([
        [saindo, { acao: 'questoes.movida', ator_id: adminId, entidade: 'questoes', antes_json: retrato('MVQ48-SAI', 'MVQ48-1.A'), depois_json: retrato('MVQ48-SAI', 'MVQ48-1.B') }],
        [jaNoDestino, { acao: 'questoes.movida', ator_id: adminId, entidade: 'questoes', antes_json: retrato('MVQ48-FICA', 'MVQ48-1.B'), depois_json: retrato('MVQ48-FICA', 'MVQ48-1.B') }],
      ]),
    );
    const tela = await listarAuditoriaDaTela(undefined);
    expect(tela.linhas.filter(({ alvo }) => alvo.startsWith('MVQ48-')).map(({ acao, alvo }) => `${alvo}: ${acao}`).sort()).toEqual([
      'MVQ48-FICA: Questão movida',
      'MVQ48-SAI: Questão movida',
    ]);
  });

  it('ARVORE-57 depois do movimento cada questão do concurso segue ligada a um subtópico (nível 3) do próprio concurso', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('MVQ57', { DI: ['MVQ57-1.A'], HB: ['MVQ57-2.A'] });
    const questoes = [await criarQuestao(concursoId, 'MVQ57-1', [ids['MVQ57-1.A'] ?? '']), await criarQuestao(concursoId, 'MVQ57-2', [ids['MVQ57-1.A'] ?? '', ids['MVQ57-2.A'] ?? ''])];

    await mover(concursoId, questoes, ids['MVQ57-2.A'] ?? '');

    const soltas = await obterPrisma().$queryRaw<{ codigo: string }[]>`
      SELECT q.codigo FROM questoes q
       WHERE q.concurso_id = ${concursoId}::uuid
         AND NOT EXISTS (SELECT 1 FROM questao_assuntos qa JOIN assuntos s ON s.id = qa.assunto_id
                          WHERE qa.questao_id = q.id AND s.nivel_arvore = 3 AND s.concurso_id = q.concurso_id)`;
    expect(soltas).toEqual([]);
    expect(await vinculosDe(questoes)).toEqual([['MVQ57-2.A*'], ['MVQ57-2.A*']]);
  });
});
