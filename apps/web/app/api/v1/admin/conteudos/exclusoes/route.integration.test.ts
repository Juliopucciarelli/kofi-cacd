import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { listarAuditoriaDaTela } from '../../../../../../servidor/admins/listar-auditoria';
import { criarAluno } from '../../../../../../teste/acesso';
import { criarApostilasNoSubtopico, criarConcursoComFrentes } from '../../../../../../teste/conteudos';
import { postarELer } from '../../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../teste/sessao';
import { POST } from './route';

let cookie: string;
let adminId: string;

/** Um concurso com um subtópico e duas apostilas nele, uma já lida por um aluno. */
async function cenario(sigla: string) {
  const subtopico = `${sigla}-1.A`;
  const { concursoId, ids } = await criarConcursoComFrentes(sigla, { DI: [subtopico] });
  const apostilas = await criarApostilasNoSubtopico(concursoId, ids[subtopico] ?? '', [{ codigo: `${subtopico}-INICIANTE` }, { codigo: `${subtopico}-AVANCADO`, trilha: 'avancado' }]);
  const [livre, lida] = [apostilas[`${subtopico}-INICIANTE`] ?? '', apostilas[`${subtopico}-AVANCADO`] ?? ''];
  await obterPrisma().conclusoes_aula.create({ data: { usuario_id: await criarAluno(`leitor-${sigla.toLowerCase()}@kofi.test`), conteudo_id: lida } });
  return { subtopico, livre, lida, ...(await postarELer(POST, '/api/v1/admin/conteudos/exclusoes', { concursoId, ids: [livre, lida] }, cookie)) };
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie, usuarioId: adminId } = await entrarComo('admin', 'admin-exclui-apostilas@kofi.test'));
});

describe('POST /api/v1/admin/conteudos/exclusoes', () => {
  it('ARVORE-50 exclui a apostila que nenhum aluno leu e recusa a lida como "ja_lida", com o código dela', async () => {
    const { subtopico, livre, lida, status, corpo } = await cenario('EXA50');

    expect([status, corpo]).toEqual([200, { excluidas: 1, recusados: [{ id: lida, codigo: `${subtopico}-AVANCADO`, motivo: 'ja_lida' }] }]);
    const prisma = obterPrisma();
    expect([await prisma.conteudos.count({ where: { id: livre } }), await prisma.conteudos.count({ where: { id: lida } }), await prisma.conclusoes_aula.count({ where: { conteudo_id: lida } })]).toEqual([0, 1, 1]);
  });

  it('ARVORE-52 a apostila excluída grava uma linha em nome do Admin com código e subtópico, mostrada como "Apostila excluída"; a recusada não grava', async () => {
    const { subtopico, livre, lida } = await cenario('EXA52');

    const linhas = await obterPrisma().auditoria.findMany({
      where: { entidade_id: { in: [livre, lida] } },
      select: { acao: true, ator_id: true, entidade: true, entidade_id: true, antes_json: true, depois_json: true },
    });
    expect(linhas).toEqual([
      { acao: 'conteudos.excluido', ator_id: adminId, entidade: 'conteudos', entidade_id: livre, antes_json: { codigo: `${subtopico}-INICIANTE`, subtopico }, depois_json: null },
    ]);
    const tela = await listarAuditoriaDaTela(undefined);
    expect(tela.linhas.filter(({ alvo }) => alvo.startsWith('EXA52-')).map(({ acao, alvo }) => `${alvo}: ${acao}`)).toEqual(['EXA52-1.A-INICIANTE: Apostila excluída']);
  });
});
