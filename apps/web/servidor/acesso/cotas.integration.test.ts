import { gerarId } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { consumoDe, criarAluno, darLicenca, idDoCacd, resultadoDoAcesso } from '../../teste/acesso';
import type { PedidoAcesso } from './garantir-acesso';
import { recursoDaApostila, recursoDaQuestao, recursoDoBaralho, recursoDoDossie } from './recursos';

type Recurso = PedidoAcesso['recurso'];

const DIA_MS = 24 * 60 * 60 * 1000;
let cacd: string;
let sequencia = 0;
const novoEmail = () => `cota${(sequencia += 1)}@kofi.test`;

const apostila = (concursoId = cacd) => recursoDaApostila({ id: gerarId(), concurso_id: concursoId });
const questao = (origem: 'cacd_oficial' | 'mesma_banca' | 'inedita') => recursoDaQuestao({ id: gerarId(), concurso_id: cacd, categoria_origem: origem });
const baralho = () => recursoDoBaralho({ id: gerarId(), concurso_id: cacd });

/** Pede cada recurso em sequência e devolve o resultado de cada um. */
async function pedir(usuarioId: string, recursos: Recurso[]): Promise<string[]> {
  const resultados: string[] = [];
  for (const recurso of recursos) resultados.push(await resultadoDoAcesso({ usuarioId, recurso }));
  return resultados;
}

const varios = (quantos: number, fabrica: () => Recurso) => Array.from({ length: quantos }, fabrica);
const linhasDe = consumoDe;

beforeAll(async () => {
  await semear(obterPrisma());
  cacd = await idDoCacd();
});

describe('cotas do Free', () => {
  it('ACESSO-21 o item já contado reabre sem contar de novo com o limite atingido, e depois de uma licença ter acabado', async () => {
    const usuarioId = await criarAluno(novoEmail());
    const abertas = varios(8, () => apostila());
    expect(await pedir(usuarioId, abertas)).toEqual(Array(8).fill('liberado'));
    expect(await pedir(usuarioId, [abertas[0] as Recurso])).toEqual(['liberado']);

    await darLicenca({ usuarioId, concursoId: cacd, produto: 'PASSAPORTE_AVANCADO', inicioEm: new Date(Date.now() - 30 * DIA_MS), fimEm: new Date(Date.now() - DIA_MS) });
    expect(await pedir(usuarioId, abertas)).toEqual(Array(8).fill('liberado'));
    expect(await pedir(usuarioId, [apostila()])).toEqual(['cota_free_esgotada']);
    expect(await linhasDe(usuarioId)).toHaveLength(8);
  });

  it('ACESSO-22 com a licença do módulo, questões e baralhos abrem além do limite sem gravar consumo_free', async () => {
    const usuarioId = await criarAluno(novoEmail());
    await darLicenca({ usuarioId, concursoId: cacd, produto: 'AVULSO_QUESTOES' });
    await darLicenca({ usuarioId, concursoId: cacd, produto: 'AVULSO_FLASHCARDS' });
    const recursos = [...varios(41, () => questao('mesma_banca')), ...varios(9, baralho)];
    expect(new Set(await pedir(usuarioId, recursos))).toEqual(new Set(['liberado']));
    expect(await linhasDe(usuarioId)).toHaveLength(0);
  });

  it('ACESSO-23 cada arquivo de apostila conta uma vez: as duas trilhas do mesmo subtópico são dois itens', async () => {
    const usuarioId = await criarAluno(novoEmail());
    const [iniciante, avancada] = [apostila(), apostila()] as [Recurso, Recurso];
    expect(await pedir(usuarioId, [iniciante, avancada, iniciante])).toEqual(['liberado', 'liberado', 'liberado']);
    const linhas = await linhasDe(usuarioId);
    expect(linhas.map((linha) => linha.recurso)).toEqual(['apostila', 'apostila']);
  });

  it('ACESSO-24 cada origem tem a sua cota de 40: a 41ª mesma_banca é recusada e a inedita ainda abre', async () => {
    const usuarioId = await criarAluno(novoEmail());
    expect(new Set(await pedir(usuarioId, varios(40, () => questao('mesma_banca'))))).toEqual(new Set(['liberado']));
    expect(await pedir(usuarioId, [questao('mesma_banca'), questao('inedita')])).toEqual(['cota_free_esgotada', 'liberado']);
    const linhas = await linhasDe(usuarioId);
    expect(linhas.filter((linha) => linha.recurso === 'questao_mesma_banca')).toHaveLength(40);
    expect(linhas.filter((linha) => linha.recurso === 'questao_inedita')).toHaveLength(1);
  });

  it('ACESSO-25 a questão cacd_oficial é recusada com o motivo cacd_oficial e nada é gravado, com as cotas sobrando', async () => {
    const usuarioId = await criarAluno(novoEmail());
    await darLicenca({ usuarioId, concursoId: cacd, produto: 'AVULSO_APOSTILAS' });
    expect(await pedir(usuarioId, [questao('cacd_oficial')])).toEqual(['cacd_oficial']);
    expect(await linhasDe(usuarioId)).toHaveLength(0);
  });

  it('ACESSO-26 o Treino Livre do Free é recusado com o motivo plano', async () => {
    const usuarioId = await criarAluno(novoEmail());
    expect(await pedir(usuarioId, [{ tipo: 'treino_livre', concursoId: cacd }])).toEqual(['plano']);
  });

  it('ACESSO-27 o Free abre 8 baralhos à escolha e o 9º é recusado com cota_free_esgotada', async () => {
    const usuarioId = await criarAluno(novoEmail());
    expect(await pedir(usuarioId, varios(9, baralho))).toEqual([...Array(8).fill('liberado'), 'cota_free_esgotada']);
    expect((await linhasDe(usuarioId)).map((linha) => linha.recurso)).toEqual(Array(8).fill('baralho'));
  });

  it('ACESSO-28 o Free abre o dossiê amostra_free sem gravar consumo e o outro é recusado com o motivo plano', async () => {
    const usuarioId = await criarAluno(novoEmail());
    const amostra = recursoDoDossie({ id: gerarId(), concurso_id: cacd, amostra_free: true });
    const outro = recursoDoDossie({ id: gerarId(), concurso_id: cacd, amostra_free: false });
    expect(await pedir(usuarioId, [amostra, amostra, outro])).toEqual(['liberado', 'liberado', 'plano']);
    expect(await linhasDe(usuarioId)).toHaveLength(0);
  });

  it('ACESSO-36 pedidos ao mesmo tempo não passam do limite: com 6 contadas, de 5 apostilas novas só 2 abrem', async () => {
    const usuarioId = await criarAluno(novoEmail());
    await pedir(usuarioId, varios(6, () => apostila()));
    const resultados = await Promise.all(varios(5, () => apostila()).map((recurso) => resultadoDoAcesso({ usuarioId, recurso })));
    expect(resultados.filter((r) => r === 'liberado')).toHaveLength(2);
    expect(resultados.filter((r) => r === 'cota_free_esgotada')).toHaveLength(3);
    expect(await linhasDe(usuarioId)).toHaveLength(8);
  });

  it('ACESSO-36 o mesmo item pedido ao mesmo tempo grava uma linha só', async () => {
    const usuarioId = await criarAluno(novoEmail());
    await pedir(usuarioId, varios(7, () => apostila()));
    const mesma = apostila();
    const resultados = await Promise.all(varios(4, () => mesma).map((recurso) => resultadoDoAcesso({ usuarioId, recurso })));
    expect(resultados).toEqual(Array(4).fill('liberado'));
    expect(await linhasDe(usuarioId)).toHaveLength(8);
  });

  it('ACESSO-37 a cota é por concurso: com 8 apostilas no CACD, o aluno ainda abre 8 em outro concurso', async () => {
    const outro = await obterPrisma().concursos.create({ data: { sigla: 'OAB', nome: 'Outro concurso' } });
    const usuarioId = await criarAluno(novoEmail());
    expect(await pedir(usuarioId, varios(8, () => apostila()))).toEqual(Array(8).fill('liberado'));
    expect(await pedir(usuarioId, varios(9, () => apostila(outro.id)))).toEqual([...Array(8).fill('liberado'), 'cota_free_esgotada']);
    const linhas = await linhasDe(usuarioId);
    expect(linhas.filter((linha) => linha.concurso_id === cacd)).toHaveLength(8);
    expect(linhas.filter((linha) => linha.concurso_id === outro.id)).toHaveLength(8);
  });
});
