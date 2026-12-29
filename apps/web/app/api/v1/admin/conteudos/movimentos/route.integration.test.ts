import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { listarAuditoriaDaTela } from '../../../../../../servidor/admins/listar-auditoria';
import { criarApostilasNoSubtopico, criarConcursoComFrentes } from '../../../../../../teste/conteudos';
import { postarELer } from '../../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../teste/sessao';
import { POST } from './route';

let cookie: string;
let adminId: string;

const mover = (concursoId: string, ids: string[], subtopicoId: string) => postarELer(POST, '/api/v1/admin/conteudos/movimentos', { concursoId, ids, subtopicoId }, cookie);

/** Código e subtópico de cada apostila do concurso, em ordem de código. */
async function apostilasDo(concursoId: string) {
  const linhas = await obterPrisma().conteudos.findMany({
    where: { concurso_id: concursoId },
    orderBy: { codigo: 'asc' },
    select: { codigo: true, conteudo_assuntos: { select: { assuntos: { select: { codigo: true } } } } },
  });
  return linhas.map(({ codigo, conteudo_assuntos }) => `${codigo} em ${conteudo_assuntos.map(({ assuntos }) => assuntos.codigo).join(',')}`);
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie, usuarioId: adminId } = await entrarComo('admin', 'admin-move-apostilas@kofi.test'));
});

describe('POST /api/v1/admin/conteudos/movimentos', () => {
  it('ARVORE-51 troca o subtópico e o código de cada apostila e recusa a que colide com uma do destino como "colide_no_destino"', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('MVA51', { DI: ['MVA51-1.A'], HB: ['MVA51-2.C'] });
    const origem = await criarApostilasNoSubtopico(concursoId, ids['MVA51-1.A'] ?? '', [{ codigo: 'MVA51-1.A-INICIANTE' }, { codigo: 'MVA51-1.A-AVANCADO', trilha: 'avancado' }]);
    await criarApostilasNoSubtopico(concursoId, ids['MVA51-2.C'] ?? '', [{ codigo: 'MVA51-2.C-AVANCADO', trilha: 'avancado' }]);
    const [iniciante, avancado] = [origem['MVA51-1.A-INICIANTE'] ?? '', origem['MVA51-1.A-AVANCADO'] ?? ''];

    const { status, corpo } = await mover(concursoId, [iniciante, avancado], ids['MVA51-2.C'] ?? '');

    expect([status, corpo]).toEqual([200, { movidas: 1, recusados: [{ id: avancado, codigo: 'MVA51-1.A-AVANCADO', motivo: 'colide_no_destino' }] }]);
    expect(await apostilasDo(concursoId)).toEqual(['MVA51-1.A-AVANCADO em MVA51-1.A', 'MVA51-2.C-AVANCADO em MVA51-2.C', 'MVA51-2.C-INICIANTE em MVA51-2.C']);
  });

  it('ARVORE-51 de duas apostilas da mesma trilha levadas ao mesmo subtópico, a primeira passa e a segunda colide', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('MVB51', { DI: ['MVB51-1.A', 'MVB51-1.B'], HB: ['MVB51-2.C'] });
    const a = await criarApostilasNoSubtopico(concursoId, ids['MVB51-1.A'] ?? '', [{ codigo: 'MVB51-1.A-INICIANTE' }]);
    const b = await criarApostilasNoSubtopico(concursoId, ids['MVB51-1.B'] ?? '', [{ codigo: 'MVB51-1.B-INICIANTE' }]);
    const ordem = [a['MVB51-1.A-INICIANTE'] ?? '', b['MVB51-1.B-INICIANTE'] ?? ''].sort();

    const { corpo } = await mover(concursoId, ordem, ids['MVB51-2.C'] ?? '');

    expect([corpo.movidas, corpo.recusados.map(({ id, motivo }: { id: string; motivo: string }) => `${id} ${motivo}`)]).toEqual([1, [`${ordem[1]} colide_no_destino`]]);
  });

  it('ARVORE-47 com destino que não é subtópico do concurso responde 400 (entrada_invalida) e não move nada', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('MVA47', { DI: ['MVA47-1.A'] });
    const { ids: deOutro } = await criarConcursoComFrentes('MVA47X', { DI: ['MVA47X-1.A'] });
    const apostila = (await criarApostilasNoSubtopico(concursoId, ids['MVA47-1.A'] ?? '', [{ codigo: 'MVA47-1.A-INICIANTE' }]))['MVA47-1.A-INICIANTE'] ?? '';

    for (const destino of [ids.DI ?? '', deOutro['MVA47X-1.A'] ?? '']) {
      const { status, corpo } = await mover(concursoId, [apostila], destino);
      expect([status, corpo.erro.codigo]).toEqual([400, 'entrada_invalida']);
    }
    expect(await apostilasDo(concursoId)).toEqual(['MVA47-1.A-INICIANTE em MVA47-1.A']);
  });

  it('ARVORE-52 a apostila movida grava uma linha em nome do Admin com código e subtópico antes e depois, mostrada como "Apostila movida"', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('MVA52', { DI: ['MVA52-1.A'], HB: ['MVA52-2.C'] });
    const apostila = (await criarApostilasNoSubtopico(concursoId, ids['MVA52-1.A'] ?? '', [{ codigo: 'MVA52-1.A-INICIANTE' }]))['MVA52-1.A-INICIANTE'] ?? '';

    await mover(concursoId, [apostila], ids['MVA52-2.C'] ?? '');

    const linhas = await obterPrisma().auditoria.findMany({ where: { entidade_id: apostila }, select: { acao: true, ator_id: true, entidade: true, antes_json: true, depois_json: true } });
    expect(linhas).toEqual([
      {
        acao: 'conteudos.movido',
        ator_id: adminId,
        entidade: 'conteudos',
        antes_json: { codigo: 'MVA52-1.A-INICIANTE', subtopico: 'MVA52-1.A' },
        depois_json: { codigo: 'MVA52-2.C-INICIANTE', subtopico: 'MVA52-2.C' },
      },
    ]);
    const tela = await listarAuditoriaDaTela(undefined);
    expect(tela.linhas.filter(({ alvo }) => alvo.startsWith('MVA52-')).map(({ acao, alvo }) => `${alvo}: ${acao}`)).toEqual(['MVA52-2.C-INICIANTE: Apostila movida']);
  });
});
