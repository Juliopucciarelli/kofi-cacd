import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { arquivoApostila, contarTabelasDaImportacaoDeApostilas } from '../../../../../../../teste/conteudos';
import { criarConcursoTeste, postarNaRota } from '../../../../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../../../../teste/sessao';
import { POST } from './route';

let cookieAdmin = '';
let concursoPadrao = '';

/** Status e corpo da prévia pedida com os arquivos dados, no concurso dado. */
async function previa(arquivos: { nome: string; conteudo: string }[], concursoId = concursoPadrao) {
  const resposta = await postarNaRota(POST, '/api/v1/admin/conteudos/importacoes/previa', { concursoId, arquivos }, cookieAdmin);
  return { corpo: (await resposta.json()) as unknown, status: resposta.status };
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  [{ cookie: cookieAdmin }, concursoPadrao] = await Promise.all([entrarComo('admin', 'admin-previa-apostilas@kofi.test'), criarConcursoTeste('PREVIAAP')]);
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

describe('POST /api/v1/admin/conteudos/importacoes/previa', () => {
  it('CONTEUDO-01 devolve novas, alteradas, iguais, as novas e alteradas por trilha e cada arquivo recusado com nome e motivo, sem gravar nada', async () => {
    const concurso = await criarConcursoTeste('PREVIAAP01');
    const comum = { concurso_id: concurso, titulo: 'Título', trilha: 'avancado' } as const;
    await obterPrisma().conteudos.createMany({
      data: [
        { ...comum, codigo: 'S1-AVANCADO', corpo_md: '# Antes' },
        { ...comum, codigo: 'S2-AVANCADO', corpo_md: '# Igual' },
      ],
    });
    const antes = await contarTabelasDaImportacaoDeApostilas();

    const resultado = await previa(
      [
        arquivoApostila('Apostila_Iniciante_Kofi_S1.md', '# Nova'),
        arquivoApostila('Apostila_Canonica_Kofi_S1.md', '# Mudou'),
        arquivoApostila('Apostila_Canonica_Kofi_S2.md', '\uFEFF# Igual'),
        arquivoApostila('Resumo_S3.md'),
      ],
      concurso,
    );
    expect(resultado).toEqual({
      status: 200,
      corpo: {
        tipo: 'previa',
        novas: 1,
        alteradas: 1,
        iguais: 1,
        porTrilha: { iniciante: 1, avancado: 1 },
        recusadas: [{ arquivo: 'Resumo_S3.md', motivo: 'Nome fora do padrão' }],
      },
    });
    expect(await contarTabelasDaImportacaoDeApostilas()).toEqual(antes);
  });

  it('CONTEUDO-03 recusa o arquivo com o nome fora do padrão e segue com os demais', async () => {
    expect(await previa([arquivoApostila('Apostila_Avancada_Kofi_S1.md'), arquivoApostila('Apostila_Iniciante_Kofi_S1.md')])).toMatchObject({
      status: 200,
      corpo: { tipo: 'previa', novas: 1, recusadas: [{ arquivo: 'Apostila_Avancada_Kofi_S1.md', motivo: 'Nome fora do padrão' }] },
    });
  });

  it('CONTEUDO-07 recusa o envio inteiro sem arquivos ou com um arquivo que não é .md, sem gravar nada', async () => {
    const antes = await contarTabelasDaImportacaoDeApostilas();
    expect(await previa([])).toEqual({ status: 200, corpo: { tipo: 'recusado', motivo: 'O envio não tem nenhum arquivo.' } });
    expect(await previa([arquivoApostila('Apostila_Iniciante_Kofi_S1.md'), arquivoApostila('notas.txt')])).toEqual({
      status: 200,
      corpo: { tipo: 'recusado', motivo: 'O arquivo notas.txt não é .md.' },
    });
    expect(await contarTabelasDaImportacaoDeApostilas()).toEqual(antes);
  });
});
