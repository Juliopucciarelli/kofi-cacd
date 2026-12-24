import { FILA_IMPORTAR_ASSUNTOS } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { arvoreMinima, contarTabelasDaImportacao, criarConcursoTeste, csvArvore, postarNaRota } from '../../../../../../teste/arvore';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../teste/sessao';
import { POST } from './route';

// O job vai para o pg-boss do worker; aqui só se confere o que foi enviado (o envio real tem teste em @kofi/integracoes).
const envio = vi.hoisted(() => ({ enviarJob: vi.fn(async () => 'job-1') }));
vi.mock('@kofi/integracoes', async (original) => ({ ...(await original<object>()), enviarJob: envio.enviarJob }));

let cookieAdmin: string;
let adminId: string;
let concursoId: string;

const confirmar = (corpo: unknown, cookie: string | null = cookieAdmin) => postarNaRota(POST, '/api/v1/admin/assuntos/importacoes', corpo, cookie);

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie: cookieAdmin, usuarioId: adminId } = await entrarComo('admin', 'admin-confirma@kofi.test'));
  concursoId = await criarConcursoTeste('CONFIRMA');
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
  envio.enviarJob.mockClear();
});

describe('POST /api/v1/admin/assuntos/importacoes', () => {
  it('ARVORE-04 cria a importação "em andamento" com o arquivo guardado e enfileira o job com o id dela', async () => {
    const conteudo = csvArvore(arvoreMinima('F1'));
    const resposta = await confirmar({ concursoId, arquivoNome: 'arvore.csv', conteudo });
    expect(resposta.status).toBe(200);
    const corpo = (await resposta.json()) as { tipo: string; id: string };
    expect(corpo.tipo).toBe('iniciada');

    const importacao = await obterPrisma().importacoes.findUniqueOrThrow({ where: { id: corpo.id } });
    expect(importacao).toMatchObject({
      concurso_id: concursoId,
      admin_id: adminId,
      tipo_ativo: 'assuntos',
      status: 'em_andamento',
      arquivo_nome: 'arvore.csv',
      conteudo,
      total_linhas: 3,
    });
    expect(envio.enviarJob).toHaveBeenCalledWith(process.env.DATABASE_URL, FILA_IMPORTAR_ASSUNTOS, { importacaoId: corpo.id });
    // A confirmação não grava assunto nenhum: quem grava é o job.
    expect(await obterPrisma().assuntos.count({ where: { concurso_id: concursoId } })).toBe(0);
  });

  it('ARVORE-15 recusa o arquivo inteiro na confirmação, sem criar importação nem enfileirar', async () => {
    const antes = await contarTabelasDaImportacao();
    const resposta = await confirmar({ concursoId, arquivoNome: 'vazio.csv', conteudo: csvArvore([]) });
    expect(await resposta.json()).toEqual({ tipo: 'recusado', motivo: 'O arquivo não tem nenhuma linha.' });
    expect(await contarTabelasDaImportacao()).toEqual(antes);
    expect(envio.enviarJob).not.toHaveBeenCalled();
  });

  it('ARVORE-27 com uma importação em andamento no concurso responde 409, sem criar outra nem enfileirar', async () => {
    const concurso = await criarConcursoTeste('ANDAMENTO');
    const pedido = { concursoId: concurso, arquivoNome: 'arvore.csv', conteudo: csvArvore(arvoreMinima('F1')) };
    expect((await confirmar(pedido)).status).toBe(200);
    envio.enviarJob.mockClear();

    const resposta = await confirmar(pedido);
    expect(resposta.status).toBe(409);
    expect(await resposta.json()).toEqual({
      erro: { codigo: 'importacao_em_andamento', mensagem: 'Já existe uma importação em andamento para este concurso' },
    });
    expect(await obterPrisma().importacoes.count({ where: { concurso_id: concurso } })).toBe(1);
    expect(envio.enviarJob).not.toHaveBeenCalled();
  });

  it('ARVORE-20 duas confirmações simultâneas no mesmo concurso: uma inicia, a outra recebe 409', async () => {
    const concurso = await criarConcursoTeste('SIMULTANEA');
    const pedido = { concursoId: concurso, arquivoNome: 'arvore.csv', conteudo: csvArvore(arvoreMinima('F1')) };
    const respostas = await Promise.all([confirmar(pedido), confirmar(pedido)]);
    expect(respostas.map((resposta) => resposta.status).sort()).toEqual([200, 409]);
    expect(await obterPrisma().importacoes.count({ where: { concurso_id: concurso } })).toBe(1);
    expect(envio.enviarJob).toHaveBeenCalledTimes(1);
  });

  it('ARVORE-16 se o job não entra na fila, a importação fecha como "falhou" e a rota responde 500', async () => {
    const concurso = await criarConcursoTeste('SEMFILA');
    envio.enviarJob.mockRejectedValueOnce(new Error('fila fora do ar'));
    const resposta = await confirmar({ concursoId: concurso, arquivoNome: 'arvore.csv', conteudo: csvArvore(arvoreMinima('F1')) });
    expect(resposta.status).toBe(500);
    const importacoes = await obterPrisma().importacoes.findMany({ where: { concurso_id: concurso } });
    expect(importacoes.map((importacao) => importacao.status)).toEqual(['falhou']);
    // Fechada, ela não trava a próxima confirmação.
    expect((await confirmar({ concursoId: concurso, arquivoNome: 'arvore.csv', conteudo: csvArvore(arvoreMinima('F1')) })).status).toBe(200);
  });

  it('ARVORE-22 sem sessão responde 401 e com sessão de aluno responde 403, sem gravar nem enfileirar', async () => {
    const { cookie: cookieAluno } = await entrarComo('aluno', 'aluno-confirma@kofi.test');
    const antes = await contarTabelasDaImportacao();
    const pedido = { concursoId, arquivoNome: 'arvore.csv', conteudo: csvArvore(arvoreMinima('F1')) };
    expect((await confirmar(pedido, null)).status).toBe(401);
    expect((await confirmar(pedido, cookieAluno)).status).toBe(403);
    expect(await contarTabelasDaImportacao()).toEqual(antes);
    expect(envio.enviarJob).not.toHaveBeenCalled();
  });
});
