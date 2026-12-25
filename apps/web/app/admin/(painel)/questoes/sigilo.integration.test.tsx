import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { abrirPaginaDeImportacao } from '../../../../teste/pagina-importacao';
import { criarConcursoComSubtopicos, csvQuestoes, questaoCertoErrado } from '../../../../teste/questoes';
import { postarNaRota } from '../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../teste/sessao';
import { POST as confirmar } from '../../../api/v1/admin/questoes/importacoes/route';
import { POST as previa } from '../../../api/v1/admin/questoes/importacoes/previa/route';
import { GET as ultima } from '../../../api/v1/admin/questoes/importacoes/ultima/route';
import PaginaQuestoes from './page';

vi.mock('next/headers', () => import('../../../../teste/cabecalhos-falsos'));
vi.mock('next/navigation', async (original) => (await import('../../../../teste/navegacao')).semRoteador(original));
vi.mock('@kofi/integracoes', async (original) => ({ ...(await original<object>()), enviarJob: vi.fn(async () => 'job-sigilo') }));

/** O texto-marca das colunas sigilosas da discursiva: não pode aparecer em nenhuma resposta nem no HTML. */
const MARCA = 'MARCA-SIGILO-7f3a';
const SIGLA = 'SIGILOQ';

const discursiva = (codigo: string, extra: Record<string, string> = {}) => ({
  ...questaoCertoErrado(codigo, SIGLA),
  tipo: 'discursiva',
  gabarito: '',
  padrao_resposta: `Padrão ${MARCA}`,
  disciplina: 'HB',
  tipo_tarefa: 'Dissertação',
  rubrica_analitica_nc: JSON.stringify([{ quesito: MARCA }]),
  avaliacao_linguistica_banca: JSON.stringify({ nota: MARCA }),
  cinco_versoes_ancora: JSON.stringify([1, 2, 3, 4, 5].map((ancora) => `${MARCA} ${ancora}`)),
  ...extra,
});

let cookie: string;
let concursoId: string;

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  const admin = await entrarComo('admin', 'admin-sigilo@kofi.test');
  cookie = admin.cookie;
  concursoId = await criarConcursoComSubtopicos(SIGLA);
  const prisma = obterPrisma();
  // Já no banco: uma discursiva com a marca nas quatro colunas e uma importação concluída com a marca no arquivo.
  await prisma.questoes.create({
    data: {
      concurso_id: concursoId,
      codigo: 'D0',
      categoria_origem: 'cacd_oficial',
      tipo: 'discursiva',
      enunciado: 'Enunciado',
      padrao_resposta: `Padrão ${MARCA}`,
      disciplina: 'HB',
      tipo_tarefa: 'Dissertação',
      rubrica_analitica_nc: [{ quesito: MARCA }],
      avaliacao_linguistica_banca: { nota: MARCA },
      cinco_versoes_ancora: [MARCA],
    },
  });
  await prisma.importacoes.create({
    data: {
      concurso_id: concursoId,
      admin_id: admin.usuarioId,
      tipo_ativo: 'questoes',
      arquivo_nome: 'discursivas.csv',
      conteudo: csvQuestoes([discursiva('D0')]),
      total_linhas: 1,
      status: 'concluida',
      linhas_inseridas: 1,
    },
  });
});

describe('sigilo da discursiva', () => {
  it('IMPQ-30 a prévia, a confirmação, a última importação e a página /admin/questoes não trazem padrão de resposta, rubrica, avaliação nem âncoras', async () => {
    const arquivo = csvQuestoes([
      discursiva('D0', { padrao_resposta: `Outro padrão ${MARCA}` }),
      discursiva('D1'),
      discursiva('D2', { rubrica_analitica_nc: `[{"quesito": "${MARCA}"` }),
    ]);
    const corpo = { concursoId, arquivoNome: 'discursivas.csv', conteudo: arquivo };

    const respostaPrevia = await (await postarNaRota(previa, '/api/v1/admin/questoes/importacoes/previa', corpo, cookie)).text();
    expect(JSON.parse(respostaPrevia)).toMatchObject({ tipo: 'previa', novas: 1, alteradas: 1, recusadas: [{ coluna: 'rubrica_analitica_nc', motivo: 'JSON inválido' }] });
    expect(respostaPrevia).not.toContain(MARCA);

    const respostaUltima = await (
      await ultima(new Request(`http://localhost:3000/api/v1/admin/questoes/importacoes/ultima?concursoId=${concursoId}`, { headers: { cookie } }), {
        params: Promise.resolve({}),
      })
    ).text();
    expect(JSON.parse(respostaUltima)).toMatchObject({ importacao: { status: 'concluida' } });
    expect(respostaUltima).not.toContain(MARCA);

    const pagina = await abrirPaginaDeImportacao(PaginaQuestoes, cookie, { concurso: concursoId });
    const html = 'html' in pagina ? pagina.html : '';
    expect(html).toContain('Última importação');
    expect(html).not.toContain(MARCA);

    const respostaConfirmacao = await (await postarNaRota(confirmar, '/api/v1/admin/questoes/importacoes', corpo, cookie)).text();
    expect(JSON.parse(respostaConfirmacao)).toMatchObject({ tipo: 'iniciada' });
    expect(respostaConfirmacao).not.toContain(MARCA);
  });
});
