import { FILA_IMPORTAR_APOSTILAS } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { arquivoApostila, contarTabelasDaImportacaoDeApostilas } from '../../../../../../teste/conteudos';
import { criarConcursoComSubtopicos } from '../../../../../../teste/questoes';
import { postarNaRota } from '../../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../teste/sessao';
import { POST } from './route';

// O job vai para o pg-boss do worker; aqui só se confere o que foi enviado.
const enviarJob = vi.hoisted(() => vi.fn(async () => 'job-apostilas'));
vi.mock('@kofi/integracoes', async (original) => ({ ...(await original<object>()), enviarJob }));

let admin: { cookie: string; usuarioId: string };

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  admin = await entrarComo('admin', 'admin-confirma-apostilas@kofi.test');
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
  enviarJob.mockClear();
});

const confirmar = (corpo: unknown) => postarNaRota(POST, '/api/v1/admin/conteudos/importacoes', corpo, admin.cookie);

describe('POST /api/v1/admin/conteudos/importacoes', () => {
  it('CONTEUDO-08 cria a importação de apostilas "em andamento" com a lista de arquivos guardada e enfileira o job conteudos.importar', async () => {
    const concursoId = await criarConcursoComSubtopicos('CONFAP08', ['S1']);
    const arquivos = [arquivoApostila('Apostila_Iniciante_Kofi_S1.md'), arquivoApostila('Apostila_Canonica_Kofi_S1.md'), arquivoApostila('Resumo.md')];
    const antes = await contarTabelasDaImportacaoDeApostilas();

    const resposta = await confirmar({ concursoId, arquivos });
    const corpo = (await resposta.json()) as { tipo: string; id: string };
    expect([resposta.status, corpo.tipo]).toEqual([200, 'iniciada']);

    const criada = await obterPrisma().importacoes.findUniqueOrThrow({ where: { id: corpo.id } });
    expect(criada).toMatchObject({ concurso_id: concursoId, admin_id: admin.usuarioId, tipo_ativo: 'conteudos', status: 'em_andamento', arquivo_nome: '3 arquivos .md', total_linhas: 3 });
    expect(JSON.parse(criada.conteudo ?? '')).toEqual(arquivos);
    expect(enviarJob).toHaveBeenCalledWith(process.env.DATABASE_URL, FILA_IMPORTAR_APOSTILAS, { importacaoId: corpo.id });
    // A confirmação não grava apostila: só a importação e a auditoria dela.
    expect(await contarTabelasDaImportacaoDeApostilas()).toEqual({ ...antes, importacoes: antes.importacoes + 1, auditoria: antes.auditoria + 1 });
  });

  it('CONTEUDO-14 com uma importação de apostilas em andamento no concurso, a nova recebe 409 com a mensagem e não é criada', async () => {
    const concursoId = await criarConcursoComSubtopicos('CONFAP14', ['S1']);
    const pedido = { concursoId, arquivos: [arquivoApostila('Apostila_Iniciante_Kofi_S1.md')] };
    expect((await confirmar(pedido)).status).toBe(200);

    const segunda = await confirmar(pedido);
    expect([segunda.status, await segunda.json()]).toEqual([
      409,
      { erro: { codigo: 'importacao_apostilas_em_andamento', mensagem: 'Já existe uma importação de apostilas em andamento neste concurso.' } },
    ]);
    expect(await obterPrisma().importacoes.count({ where: { concurso_id: concursoId, tipo_ativo: 'conteudos' } })).toBe(1);
    expect(enviarJob).toHaveBeenCalledTimes(1);
  });

  it('CONTEUDO-14 duas confirmações ao mesmo tempo criam uma importação só; a de questões em andamento não trava a de apostilas', async () => {
    const concursoId = await criarConcursoComSubtopicos('CONFAP14B', ['S1']);
    await obterPrisma().importacoes.create({ data: { concurso_id: concursoId, admin_id: admin.usuarioId, tipo_ativo: 'questoes', arquivo_nome: 'q.csv', total_linhas: 1, status: 'em_andamento' } });
    const pedido = { concursoId, arquivos: [arquivoApostila('Apostila_Canonica_Kofi_S1.md')] };

    const respostas = await Promise.all([confirmar(pedido), confirmar(pedido)]);
    expect(respostas.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await obterPrisma().importacoes.count({ where: { concurso_id: concursoId, tipo_ativo: 'conteudos' } })).toBe(1);
  });

  it('CONTEUDO-07 a confirmação de um envio recusado devolve o motivo e não cria importação nem enfileira nada', async () => {
    const concursoId = await criarConcursoComSubtopicos('CONFAP07', ['S1']);
    const antes = await contarTabelasDaImportacaoDeApostilas();
    const resposta = await confirmar({ concursoId, arquivos: [] });
    expect(await resposta.json()).toEqual({ tipo: 'recusado', motivo: 'O envio não tem nenhum arquivo.' });
    expect(enviarJob).not.toHaveBeenCalled();
    expect(await contarTabelasDaImportacaoDeApostilas()).toEqual(antes);
  });
});
