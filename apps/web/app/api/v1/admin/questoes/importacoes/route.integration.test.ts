import { FILA_IMPORTAR_QUESTOES } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { contarTabelasDaImportacaoDeQuestoes, criarConcursoComSubtopicos, csvQuestoes, questaoCertoErrado } from '../../../../../../teste/questoes';
import { postarNaRota } from '../../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../teste/sessao';
import { POST } from './route';

// O job vai para o pg-boss do worker; aqui só se confere o que foi enviado.
const fila = vi.hoisted(() => ({ enviar: vi.fn(async () => 'job-q') }));
vi.mock('@kofi/integracoes', async (original) => ({ ...(await original<object>()), enviarJob: fila.enviar }));

const sessao = { cookie: '', adminId: '' };

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  const admin = await entrarComo('admin', 'admin-confirma-questoes@kofi.test');
  sessao.cookie = admin.cookie;
  sessao.adminId = admin.usuarioId;
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
  fila.enviar.mockClear();
});

describe('POST /api/v1/admin/questoes/importacoes', () => {
  it('IMPQ-04 cria a importação de questões "em andamento", guarda o arquivo e enfileira o job questoes.importar com o id dela', async () => {
    const concursoId = await criarConcursoComSubtopicos('CONFQ04');
    const conteudo = csvQuestoes([questaoCertoErrado('Q1', 'CONFQ04'), questaoCertoErrado('Q2', 'CONFQ04')]);
    const antes = await contarTabelasDaImportacaoDeQuestoes();

    const resposta = await postarNaRota(POST, '/api/v1/admin/questoes/importacoes', { concursoId, arquivoNome: 'Questões (v1).csv', conteudo }, sessao.cookie);
    expect(resposta.status).toBe(200);
    const corpo = (await resposta.json()) as { tipo: string; id: string };
    expect(corpo.tipo).toBe('iniciada');

    expect(await obterPrisma().importacoes.findUniqueOrThrow({ where: { id: corpo.id } })).toMatchObject({
      concurso_id: concursoId,
      admin_id: sessao.adminId,
      tipo_ativo: 'questoes',
      status: 'em_andamento',
      arquivo_nome: 'Questões (v1).csv',
      conteudo,
      total_linhas: 2,
    });
    expect(fila.enviar).toHaveBeenCalledWith(process.env.DATABASE_URL, FILA_IMPORTAR_QUESTOES, { importacaoId: corpo.id });
    // Quem grava as questões é o job: a confirmação só cria a importação e a auditoria dela.
    expect(await contarTabelasDaImportacaoDeQuestoes()).toEqual({ ...antes, importacoes: antes.importacoes + 1, auditoria: antes.auditoria + 1 });
  });

  it('IMPQ-20 duas confirmações ao mesmo tempo no concurso criam uma importação só e a outra recebe "Já existe uma importação em andamento para este concurso"', async () => {
    const concursoId = await criarConcursoComSubtopicos('CONFQ20');
    const pedido = { concursoId, arquivoNome: 'questoes.csv', conteudo: csvQuestoes([questaoCertoErrado('Q1', 'CONFQ20')]) };
    const respostas = await Promise.all([0, 1].map(() => postarNaRota(POST, '/api/v1/admin/questoes/importacoes', pedido, sessao.cookie)));
    expect(respostas.map((resposta) => resposta.status).sort()).toEqual([200, 409]);
    const recusada = respostas.find((resposta) => resposta.status === 409);
    expect(await recusada?.json()).toEqual({ erro: { codigo: 'importacao_em_andamento', mensagem: 'Já existe uma importação em andamento para este concurso' } });
    expect(await obterPrisma().importacoes.count({ where: { concurso_id: concursoId } })).toBe(1);
    expect(fila.enviar).toHaveBeenCalledTimes(1);
  });
});
