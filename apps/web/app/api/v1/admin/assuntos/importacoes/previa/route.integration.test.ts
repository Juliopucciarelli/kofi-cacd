import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { arvoreMinima, contarTabelasDaImportacao, criarConcursoTeste, csvArvore } from '../../../../../../../teste/arvore';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../../teste/sessao';
import { POST } from './route';

let cookieAdmin: string;
let concursoId: string;

/** `cookie` nulo chama sem sessão. */
function previa(corpo: unknown, cookie: string | null = cookieAdmin) {
  return POST(
    new Request('http://localhost:3000/api/v1/admin/assuntos/importacoes/previa', {
      method: 'POST',
      headers: { ...(cookie ? { cookie } : {}), 'content-type': 'application/json' },
      body: JSON.stringify(corpo),
    }),
    { params: Promise.resolve({}) },
  );
}

const pedido = (conteudo: string) => ({ concursoId, arquivoNome: 'arvore.csv', conteudo });

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie: cookieAdmin } = await entrarComo('admin', 'admin-previa@kofi.test'));
  concursoId = await criarConcursoTeste('PREVIA');
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

describe('POST /api/v1/admin/assuntos/importacoes/previa', () => {
  it('ARVORE-22 sem sessão responde 401 e com sessão de aluno responde 403, sem ler nem gravar nada', async () => {
    const { cookie: cookieAluno } = await entrarComo('aluno', 'aluno-previa@kofi.test');
    const antes = await contarTabelasDaImportacao();

    const semSessao = await previa(pedido(csvArvore(arvoreMinima('F1'))), null);
    expect(semSessao.status).toBe(401);
    expect(((await semSessao.json()) as { erro: { codigo: string } }).erro.codigo).toBe('nao_autenticado');

    const deAluno = await previa(pedido(csvArvore(arvoreMinima('F1'))), cookieAluno);
    expect(deAluno.status).toBe(403);
    expect(((await deAluno.json()) as { erro: { codigo: string } }).erro.codigo).toBe('sem_permissao');

    expect(await contarTabelasDaImportacao()).toEqual(antes);
  });

  it('ARVORE-03 a prévia de um Admin devolve o resumo e não grava nada em assuntos, importacoes ou auditoria', async () => {
    const antes = await contarTabelasDaImportacao();
    const resposta = await previa(pedido(csvArvore([...arvoreMinima('F1'), ...arvoreMinima('F2')])));
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({
      tipo: 'previa',
      novos: 6,
      alterados: 0,
      iguais: 0,
      paisDeduzidos: 0,
      ausentes: [],
      porFaixa: [
        { faixa: 'A', rotulo: 'Muito Alta', total: 2 },
        { faixa: 'B', rotulo: 'Alta', total: 0 },
        { faixa: 'C', rotulo: 'Média', total: 0 },
        { faixa: 'D', rotulo: 'Complementar', total: 0 },
      ],
      recusadas: [],
    });
    expect(await contarTabelasDaImportacao()).toEqual(antes);
  });

  it('ARVORE-02 compara com o banco do concurso: novos, alterados, iguais, ausentes e recusadas com linha, coluna e motivo', async () => {
    const outro = await criarConcursoTeste('PREVIA02');
    const prisma = obterPrisma();
    // No banco: a frente igual à do arquivo, o item com outro nome e uma frente que o arquivo não traz.
    const frente = await prisma.assuntos.create({ data: { concurso_id: outro, codigo: 'F1', nivel_arvore: 1, ordem: 1, ordem_edital: 1, nome: 'Frente F1' } });
    await prisma.assuntos.create({ data: { concurso_id: outro, pai_id: frente.id, codigo: 'F1.1', nivel_arvore: 2, ordem: 1, ordem_edital: 2, nome: 'Nome antigo' } });
    await prisma.assuntos.create({ data: { concurso_id: outro, codigo: 'F9', nivel_arvore: 1, ordem: 9, ordem_edital: 9, nome: 'Frente F9' } });
    const linhas = [...arvoreMinima('F1'), { ...arvoreMinima('F1')[2], codigo: 'F1.1.2', faixa_incidencia_ref: '' }];

    const resposta = await previa({ concursoId: outro, arquivoNome: 'arvore.csv', conteudo: csvArvore(linhas) });
    expect(await resposta.json()).toMatchObject({
      tipo: 'previa',
      novos: 1,
      alterados: 1,
      iguais: 1,
      ausentes: ['F9'],
      recusadas: [{ linha: 5, coluna: 'faixa_incidencia_ref', motivo: 'Subtópico sem faixa de incidência A, B, C ou D' }],
    });
  });

  it('ARVORE-15 recusa o arquivo inteiro com o motivo e não grava nada', async () => {
    const antes = await contarTabelasDaImportacao();
    const semColunas = await previa(pedido('\uFEFF"codigo","nome"\r\n"F1","História"\r\n'));
    expect(await semColunas.json()).toEqual({ tipo: 'recusado', motivo: 'Faltam colunas no cabeçalho: pai_codigo, nivel_arvore, ordem, faixa_incidencia_ref.' });

    // Acima de 25 MB o corpo ainda passa pela rota (o limite de 1 MB das outras rotas não vale aqui) e o arquivo é recusado.
    const grande = csvArvore([{ ...arvoreMinima('F1')[0], nome: 'x'.repeat(26 * 1024 * 1024) }]);
    const resposta = await previa(pedido(grande));
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ tipo: 'recusado', motivo: 'O arquivo passa de 25 MB.' });

    expect(await contarTabelasDaImportacao()).toEqual(antes);
  });
});
