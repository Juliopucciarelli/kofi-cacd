import { obterPrisma, REFERENCIAS_DE_QUESTAO, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { listarAuditoriaDaTela } from '../../../../../../servidor/admins/listar-auditoria';
import { criarAluno } from '../../../../../../teste/acesso';
import { chavesEstrangeirasPara, comoChaves } from '../../../../../../teste/banco';
import { criarConcursoComFrentes } from '../../../../../../teste/conteudos';
import { criarQuestao } from '../../../../../../teste/questoes';
import { postarNaRota } from '../../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../teste/sessao';
import { GET as listar } from '../route';
import { POST } from './route';

let cookie: string;
let adminId: string;

async function excluir(concursoId: string, ids: string[]) {
  const resposta = await postarNaRota(POST, '/api/v1/admin/questoes/exclusoes', { concursoId, ids }, cookie);
  return { status: resposta.status, corpo: await resposta.json() };
}

/** Um concurso com um subtópico e um aluno; `questao` grava uma questão ligada ao subtópico. */
async function cenario(sigla: string) {
  const { concursoId, ids } = await criarConcursoComFrentes(sigla, { DI: [`${sigla}-1.A`] });
  const subtopico = ids[`${sigla}-1.A`] ?? '';
  const aluno = await criarAluno(`aluno-${sigla.toLowerCase()}@kofi.test`);
  return { concursoId, subtopico, aluno, questao: (codigo: string) => criarQuestao(concursoId, codigo, [subtopico]) };
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie, usuarioId: adminId } = await entrarComo('admin', 'admin-exclui-questoes@kofi.test'));
});

describe('POST /api/v1/admin/questoes/exclusoes', () => {
  it('ARVORE-44 apaga a questão sem uso e desativa a respondida, a no caderno de erros e a com reporte, e conta cada grupo', async () => {
    const { concursoId, subtopico, aluno, questao } = await cenario('EXQ44');
    const prisma = obterPrisma();
    const [livre, respondida, noCaderno, reportada] = [await questao('Q-LIVRE'), await questao('Q-RESP'), await questao('Q-CAD'), await questao('Q-REP')];
    await prisma.respostas.create({ data: { usuario_id: aluno, concurso_id: concursoId, questao_id: respondida, resposta_marcada: 'C', acertou: true } });
    await prisma.caderno_erros.create({ data: { usuario_id: aluno, concurso_id: concursoId, questao_id: noCaderno, assunto_id: subtopico } });
    await prisma.reportes_erro.create({ data: { usuario_id: aluno, concurso_id: concursoId, questao_id: reportada, categoria: 'gabarito', descricao: 'Gabarito errado' } });

    const { status, corpo } = await excluir(concursoId, [livre, respondida, noCaderno, reportada]);

    expect([status, corpo]).toEqual([200, { apagadas: 1, desativadas: 3, recusados: [] }]);
    const restantes = await prisma.questoes.findMany({ where: { concurso_id: concursoId }, orderBy: { codigo: 'asc' }, select: { codigo: true, ativo: true } });
    expect(restantes).toEqual([
      { codigo: 'Q-CAD', ativo: false },
      { codigo: 'Q-REP', ativo: false },
      { codigo: 'Q-RESP', ativo: false },
    ]);
  });

  it('ARVORE-44 a conferência de uso cobre toda chave estrangeira do banco que aponta para questoes', async () => {
    expect(await chavesEstrangeirasPara('questoes')).toEqual(comoChaves([...REFERENCIAS_DE_QUESTAO, { tabela: 'questao_assuntos', coluna: 'questao_id' }]));
  });

  it('ARVORE-45 a questão desativada aparece como "Inativa" na lista e mantém os vínculos e a resposta do aluno', async () => {
    const { concursoId, subtopico, aluno, questao } = await cenario('EXQ45');
    const prisma = obterPrisma();
    const id = await questao('Q-USADA');
    await prisma.respostas.create({ data: { usuario_id: aluno, concurso_id: concursoId, questao_id: id, resposta_marcada: 'E', acertou: false } });

    expect((await excluir(concursoId, [id])).corpo).toEqual({ apagadas: 0, desativadas: 1, recusados: [] });

    const resposta = await listar(new Request(`http://localhost:3000/api/v1/admin/questoes?concursoId=${concursoId}`, { headers: { cookie } }), { params: Promise.resolve({}) });
    expect((await resposta.json()).linhas).toEqual([{ id, codigo: 'Q-USADA', tipo: 'certo_errado', subtopico: 'EXQ45-1.A', ano: null, ativa: false }]);
    expect(await prisma.questao_assuntos.findMany({ where: { questao_id: id }, select: { assunto_id: true, principal: true } })).toEqual([{ assunto_id: subtopico, principal: true }]);
    expect(await prisma.respostas.count({ where: { questao_id: id } })).toBe(1);
  });

  it('ARVORE-48 cada questão apagada ou desativada grava uma linha em nome do Admin com código, subtópicos e situação, mostrada como "Questão apagada" e "Questão desativada"', async () => {
    const { concursoId, aluno, questao } = await cenario('EXQ48');
    const prisma = obterPrisma();
    const [livre, usada, jaInativa] = [await questao('EXQ48-LIVRE'), await questao('EXQ48-USADA'), await questao('EXQ48-INATIVA')];
    await prisma.questoes.update({ where: { id: jaInativa }, data: { ativo: false } });
    for (const questaoId of [usada, jaInativa]) {
      await prisma.respostas.create({ data: { usuario_id: aluno, concurso_id: concursoId, questao_id: questaoId, resposta_marcada: 'C', acertou: true } });
    }

    expect((await excluir(concursoId, [livre, usada, jaInativa])).corpo).toEqual({ apagadas: 1, desativadas: 2, recusados: [] });

    const linhas = await prisma.auditoria.findMany({
      where: { entidade_id: { in: [livre, usada, jaInativa] } },
      select: { acao: true, ator_id: true, entidade: true, entidade_id: true, antes_json: true, depois_json: true },
    });
    const retrato = (codigo: string, ativa: boolean) => ({ codigo, subtopicos: ['EXQ48-1.A'], ativa });
    expect(new Map(linhas.map(({ entidade_id, ...linha }) => [entidade_id, linha]))).toEqual(
      new Map([
        [livre, { acao: 'questoes.apagada', ator_id: adminId, entidade: 'questoes', antes_json: retrato('EXQ48-LIVRE', true), depois_json: null }],
        [usada, { acao: 'questoes.desativada', ator_id: adminId, entidade: 'questoes', antes_json: retrato('EXQ48-USADA', true), depois_json: retrato('EXQ48-USADA', false) }],
        [jaInativa, { acao: 'questoes.desativada', ator_id: adminId, entidade: 'questoes', antes_json: retrato('EXQ48-INATIVA', false), depois_json: retrato('EXQ48-INATIVA', false) }],
      ]),
    );

    const tela = await listarAuditoriaDaTela(undefined);
    expect(tela.linhas.filter(({ alvo }) => alvo.startsWith('EXQ48-')).map(({ acao, alvo }) => `${alvo}: ${acao}`).sort()).toEqual([
      'EXQ48-INATIVA: Questão desativada',
      'EXQ48-LIVRE: Questão apagada',
      'EXQ48-USADA: Questão desativada',
    ]);
  });
});
