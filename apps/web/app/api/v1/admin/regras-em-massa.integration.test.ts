import { randomUUID } from 'node:crypto';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { criarAluno } from '../../../../teste/acesso';
import { criarApostilasNoSubtopico, criarConcursoComFrentes } from '../../../../teste/conteudos';
import { criarQuestao } from '../../../../teste/questoes';
import { postarELer } from '../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../teste/sessao';
import { POST as excluirApostilas } from './conteudos/exclusoes/route';
import { POST as moverApostilas } from './conteudos/movimentos/route';
import { POST as excluirQuestoes } from './questoes/exclusoes/route';
import { POST as moverQuestoes } from './questoes/movimentos/route';
import { GET as listarQuestoes } from './questoes/route';
import { POST as excluirNos } from './raiox/exclusoes/route';

type Tipo = 'raiox' | 'questoes' | 'conteudos';

/** As cinco ações em massa: a rota, o que ela age e o campo do resumo que conta os itens feitos. */
const ACOES = [
  { caminho: '/api/v1/admin/raiox/exclusoes', rota: excluirNos, tipo: 'raiox', feitos: 'excluidos', move: false },
  { caminho: '/api/v1/admin/questoes/exclusoes', rota: excluirQuestoes, tipo: 'questoes', feitos: 'apagadas', move: false },
  { caminho: '/api/v1/admin/questoes/movimentos', rota: moverQuestoes, tipo: 'questoes', feitos: 'movidas', move: true },
  { caminho: '/api/v1/admin/conteudos/exclusoes', rota: excluirApostilas, tipo: 'conteudos', feitos: 'excluidas', move: false },
  { caminho: '/api/v1/admin/conteudos/movimentos', rota: moverApostilas, tipo: 'conteudos', feitos: 'movidas', move: true },
] as const;

type Acao = (typeof ACOES)[number];

let admin: string;
let aluno: string;

/**
 * Dois concursos; no primeiro, DI-1.A e DI-1.B (o destino dos movimentos). `alvo` é um item do tipo da ação no
 * primeiro, que ela consegue fazer (o nó vazio DI-1.B no Raio X); `estranho`, um do mesmo tipo no segundo.
 */
async function cenario(sigla: string, tipo: Tipo) {
  const [a, b] = [`${sigla}-1.A`, `${sigla}-1.B`];
  const { concursoId, ids } = await criarConcursoComFrentes(sigla, { DI: [a, b] });
  const outro = await criarConcursoComFrentes(`${sigla}X`, { DI: [`${sigla}X-1.A`] });
  const subtopicoDoOutro = outro.ids[`${sigla}X-1.A`] ?? '';
  const destino = ids[b] ?? '';
  if (tipo === 'raiox') return { concursoId, destino, alvo: destino, estranho: subtopicoDoOutro };
  if (tipo === 'questoes') {
    return { concursoId, destino, alvo: await criarQuestao(concursoId, `${sigla}-Q`, [ids[a] ?? '']), estranho: await criarQuestao(outro.concursoId, `${sigla}X-Q`, [subtopicoDoOutro]) };
  }
  const apostila = async (id: string, subtopico: string, codigo: string) => (await criarApostilasNoSubtopico(id, subtopico, [{ codigo }]))[codigo] ?? '';
  return { concursoId, destino, alvo: await apostila(concursoId, ids[a] ?? '', `${a}-INICIANTE`), estranho: await apostila(outro.concursoId, subtopicoDoOutro, `${sigla}X-1.A-INICIANTE`) };
}

const corpoDe = (acao: Acao, concursoId: string, ids: string[], destino: string) => ({ concursoId, ids, ...(acao.move ? { subtopicoId: destino } : {}) });

/** O item ainda existe e nenhuma auditoria foi gravada para ele. */
async function intacto(tipo: Tipo, id: string): Promise<[number, number]> {
  const prisma = obterPrisma();
  const existe = tipo === 'raiox' ? prisma.assuntos.count({ where: { id } }) : tipo === 'questoes' ? prisma.questoes.count({ where: { id } }) : prisma.conteudos.count({ where: { id } });
  return [await existe, await prisma.auditoria.count({ where: { entidade_id: id } })];
}

const TABELAS_DO_ALUNO = [
  'respostas',
  'respostas_simulado',
  'caderno_erros',
  'caderno_notas',
  'base_conhecimento',
  'base_conhecimento_eventos',
  'discursivas_submissoes',
  'tarefas',
  'tarefa_questoes',
  'flashcards_cartoes',
] as const;

/** Cada tabela de dado de aluno de ARVORE-56 com o número de linhas e um resumo do conteúdo de todas. */
async function retratoDoAluno() {
  const prisma = obterPrisma();
  const linhas: { tabela: string; linhas: number; resumo: string }[] = [];
  for (const tabela of TABELAS_DO_ALUNO) {
    const [retrato] = await prisma.$queryRawUnsafe<{ linhas: number; resumo: string }[]>(
      `SELECT count(*)::int AS linhas, md5(coalesce(string_agg(t::text, '|' ORDER BY t::text), '')) AS resumo FROM ${tabela} t`,
    );
    linhas.push({ tabela, linhas: retrato?.linhas ?? 0, resumo: retrato?.resumo ?? '' });
  }
  return linhas;
}

beforeAll(async () => {
  await semear(obterPrisma());
  usarAmbienteWebDeTeste();
  ({ cookie: admin } = await entrarComo('admin', 'admin-regras-em-massa@kofi.test'));
  ({ cookie: aluno } = await entrarComo('aluno', 'aluno-regras-em-massa@kofi.test'));
});

describe('regras comuns das ações em massa', () => {
  it.each(ACOES)('ARVORE-53 $caminho responde 400 (entrada_invalida) com mais de 50 itens, nenhum item ou id que não é UUID, e não muda nada', async (acao) => {
    const { concursoId, destino, alvo } = await cenario(`R53${ACOES.indexOf(acao)}`, acao.tipo);

    for (const ids of [[alvo, ...Array.from({ length: 50 }, () => randomUUID())], [], [alvo, 'nao-e-uuid']]) {
      const { status, corpo } = await postarELer(acao.rota, acao.caminho, corpoDe(acao, concursoId, ids, destino), admin);
      expect([status, corpo.erro?.codigo]).toEqual([400, 'entrada_invalida']);
    }
    expect(await intacto(acao.tipo, alvo)).toEqual([1, 0]);
  });

  it.each(ACOES)('ARVORE-54 $caminho recusa com "nao_encontrado" o item de outro concurso e o que não existe, e segue com os demais', async (acao) => {
    const { concursoId, destino, alvo, estranho } = await cenario(`R54${ACOES.indexOf(acao)}`, acao.tipo);
    const sumido = randomUUID();

    const { status, corpo } = await postarELer(acao.rota, acao.caminho, corpoDe(acao, concursoId, [alvo, estranho, sumido], destino), admin);

    expect([status, corpo[acao.feitos], corpo.recusados]).toEqual([
      200,
      1,
      [
        { id: estranho, codigo: null, motivo: 'nao_encontrado' },
        { id: sumido, codigo: null, motivo: 'nao_encontrado' },
      ],
    ]);
    expect(await intacto(acao.tipo, estranho)).toEqual([1, 0]);
  });

  it.each(ACOES)('ARVORE-55 $caminho responde 401 sem sessão e 403 com sessão de aluno, sem mudar nada', async (acao) => {
    const { concursoId, destino, alvo } = await cenario(`R55${ACOES.indexOf(acao)}`, acao.tipo);
    const corpo = corpoDe(acao, concursoId, [alvo], destino);

    const respostas = [await postarELer(acao.rota, acao.caminho, corpo, null), await postarELer(acao.rota, acao.caminho, corpo, aluno)];

    expect(respostas.map(({ status }) => status)).toEqual([401, 403]);
    expect(await intacto(acao.tipo, alvo)).toEqual([1, 0]);
  });

  it('ARVORE-55 a lista de questões responde 401 sem sessão e 403 com sessão de aluno', async () => {
    const { concursoId } = await criarConcursoComFrentes('R55L', { DI: ['R55L-1.A'] });
    const pedir = (cookie: string | null) =>
      listarQuestoes(new Request(`http://localhost:3000/api/v1/admin/questoes?concursoId=${concursoId}`, { headers: cookie ? { cookie } : {} }), { params: Promise.resolve({}) });

    expect([(await pedir(null)).status, (await pedir(aluno)).status]).toEqual([401, 403]);
  });

  it('ARVORE-56 as cinco ações não mudam nenhuma linha de respostas, caderno de erros, notas, base, discursivas, tarefas e flashcards', async () => {
    const { concursoId, ids } = await criarConcursoComFrentes('R56', { DI: ['R56-1.A', 'R56-1.B', 'R56-1.C'] });
    const [a, b, vazio] = [ids['R56-1.A'] ?? '', ids['R56-1.B'] ?? '', ids['R56-1.C'] ?? ''];
    const prisma = obterPrisma();
    const usuario = await criarAluno('aluno-dados-r56@kofi.test');
    const questoes = [await criarQuestao(concursoId, 'R56-Q1', [a]), await criarQuestao(concursoId, 'R56-Q2', [a])];
    for (const questaoId of questoes) {
      await prisma.respostas.create({ data: { usuario_id: usuario, concurso_id: concursoId, questao_id: questaoId, resposta_marcada: 'C', acertou: true } });
      await prisma.caderno_erros.create({ data: { usuario_id: usuario, concurso_id: concursoId, questao_id: questaoId, assunto_id: a } });
    }
    const apostilas = Object.values(await criarApostilasNoSubtopico(concursoId, a, [{ codigo: 'R56-1.A-INICIANTE' }, { codigo: 'R56-1.A-AVANCADO', trilha: 'avancado' }]));
    const antes = await retratoDoAluno();

    const enviar = async (acao: Acao, alvos: string[]) => (await postarELer(acao.rota, acao.caminho, corpoDe(acao, concursoId, alvos, b), admin)).status;
    const [nos, apagarQuestoes, moverQ, apagarApostilas, moverA] = ACOES;
    expect([
      await enviar(moverQ, questoes),
      await enviar(apagarQuestoes, questoes),
      await enviar(moverA, apostilas),
      await enviar(apagarApostilas, apostilas),
      await enviar(nos, [a, b, vazio]),
    ]).toEqual([200, 200, 200, 200, 200]);

    expect(await retratoDoAluno()).toEqual(antes);
    expect(antes.filter(({ linhas }) => linhas > 0).map(({ tabela }) => tabela)).toEqual(expect.arrayContaining(['respostas', 'caderno_erros']));
  });
});
