import { ErroDominio, gerarId, RESERVA_IA_SEG } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { consumoDe, criarAluno, darLicenca, idDoCacd, resultadoDoAcesso } from '../../teste/acesso';
import { type RecursoDeIa, reservarCota } from './garantir-acesso';
import { recursoDaCorrecao } from './recursos';

type Frente = 'ING' | 'ESP' | 'FR' | 'LIT';

const MINUTO_MS = 60 * 1000;
let cacd: string;
let numero = 0;
const proximoEmail = () => `ia${(numero += 1)}@kofi.test`;
const correcao = () => recursoDaCorrecao({ id: gerarId(), concurso_id: cacd });
const testeNivel = (frente: Frente): RecursoDeIa => ({ tipo: 'idiomas_teste_nivel', frente, id: gerarId(), concursoId: cacd });
const rodada = (frente: Frente): RecursoDeIa => ({ tipo: 'idiomas_rodada', frente, id: gerarId(), concursoId: cacd });

/** Reserva e confirma, como a feature de IA faz depois de uma chamada com sucesso; devolve o resultado. */
async function usarIa(usuarioId: string, recurso: RecursoDeIa): Promise<string> {
  try {
    const reserva = await reservarCota({ usuarioId, recurso });
    await reserva?.confirmar();
    return 'liberado';
  } catch (erro) {
    if (!(erro instanceof ErroDominio)) throw erro;
    return String(erro.detalhes?.motivo);
  }
}

async function usarVarias(usuarioId: string, recursos: RecursoDeIa[]): Promise<string[]> {
  const resultados: string[] = [];
  for (const recurso of recursos) resultados.push(await usarIa(usuarioId, recurso));
  return resultados;
}

beforeAll(async () => {
  await semear(obterPrisma());
  cacd = await idDoCacd();
});

describe('cotas de IA do Free', () => {
  it('ACESSO-29 cada frente libera 1 Teste de Nível e 3 rodadas com contagem própria, e o relatório da frente', async () => {
    const usuarioId = await criarAluno(proximoEmail());
    for (const frente of ['ING', 'ESP', 'FR', 'LIT'] as const) {
      expect(await usarVarias(usuarioId, [testeNivel(frente), rodada(frente), rodada(frente), rodada(frente)])).toEqual(Array(4).fill('liberado'));
      expect(await resultadoDoAcesso({ usuarioId, recurso: { tipo: 'idiomas_relatorio', frente, concursoId: cacd } })).toBe('liberado');
    }
    const linhas = await consumoDe(usuarioId);
    expect(linhas.filter((linha) => linha.recurso === 'idiomas_rodada:ESP')).toHaveLength(3);
    expect(linhas.filter((linha) => linha.recurso === 'idiomas_teste_nivel:LIT')).toHaveLength(1);
    expect(linhas.every((linha) => linha.reservado_ate === null)).toBe(true);
  });

  it('ACESSO-30 o segundo Teste de Nível e a quarta rodada da frente são recusados com cota_free_esgotada', async () => {
    const usuarioId = await criarAluno(proximoEmail());
    expect(await usarVarias(usuarioId, [testeNivel('ING'), testeNivel('ING')])).toEqual(['liberado', 'cota_free_esgotada']);
    expect(await usarVarias(usuarioId, [rodada('FR'), rodada('FR'), rodada('FR'), rodada('FR')])).toEqual([...Array(3).fill('liberado'), 'cota_free_esgotada']);
    expect(await consumoDe(usuarioId)).toHaveLength(4);
  });

  it('ACESSO-31 antes da IA a correção entra como reserva com prazo, ocupa a vaga, e só depois do sucesso vira consumo', async () => {
    const usuarioId = await criarAluno(proximoEmail());
    const agora = new Date();
    const primeira = await reservarCota({ usuarioId, recurso: correcao(), agora });
    const [linha] = await consumoDe(usuarioId);
    expect(linha?.reservado_ate?.getTime()).toBe(agora.getTime() + RESERVA_IA_SEG * 1000);

    const segunda = await reservarCota({ usuarioId, recurso: correcao() });
    expect(await usarIa(usuarioId, correcao())).toBe('cota_free_esgotada');

    await primeira?.confirmar();
    await segunda?.confirmar();
    expect((await consumoDe(usuarioId)).map((l) => l.reservado_ate)).toEqual([null, null]);
  });

  it('ACESSO-31 o retry com o mesmo id reaproveita a reserva e não conta duas vezes', async () => {
    const usuarioId = await criarAluno(proximoEmail());
    const mesma = correcao();
    await reservarCota({ usuarioId, recurso: mesma });
    const retry = await reservarCota({ usuarioId, recurso: mesma });
    await retry?.confirmar();
    expect(await reservarCota({ usuarioId, recurso: mesma })).toBeNull();
    expect(await consumoDe(usuarioId)).toHaveLength(1);
  });

  it('ACESSO-32 o Free e o Passaporte Iniciante corrigem 2 discursivas quaisquer na vida da conta; a terceira é recusada', async () => {
    for (const produto of [null, 'PASSAPORTE_INICIANTE']) {
      const usuarioId = await criarAluno(proximoEmail());
      if (produto) await darLicenca({ usuarioId, concursoId: cacd, produto });
      expect(await usarVarias(usuarioId, [correcao(), correcao(), correcao()])).toEqual(['liberado', 'liberado', 'cota_free_esgotada']);
      expect((await consumoDe(usuarioId)).map((linha) => linha.recurso)).toEqual(['discursiva', 'discursiva']);
    }
  });

  it('ACESSO-32 com AVULSO_DISCURSIVAS a correção não reserva nem grava nada', async () => {
    const usuarioId = await criarAluno(proximoEmail());
    await darLicenca({ usuarioId, concursoId: cacd, produto: 'AVULSO_DISCURSIVAS' });
    expect(await reservarCota({ usuarioId, recurso: correcao() })).toBeNull();
    expect(await consumoDe(usuarioId)).toHaveLength(0);
  });

  it('ACESSO-33 quando a IA falha, liberar apaga a reserva e a vaga volta sem contar o item', async () => {
    const usuarioId = await criarAluno(proximoEmail());
    const reserva = await reservarCota({ usuarioId, recurso: correcao() });
    await reserva?.liberar();
    expect(await consumoDe(usuarioId)).toHaveLength(0);
    expect(await usarVarias(usuarioId, [correcao(), correcao()])).toEqual(['liberado', 'liberado']);
  });

  it('ACESSO-33 a reserva vencida não ocupa vaga, e confirmá-la sem vaga é recusado e não conta', async () => {
    const usuarioId = await criarAluno(proximoEmail());
    const vencida = await reservarCota({ usuarioId, recurso: correcao(), agora: new Date(Date.now() - 10 * MINUTO_MS) });
    expect(await usarVarias(usuarioId, [correcao(), correcao()])).toEqual(['liberado', 'liberado']);
    expect(await vencida?.confirmar().then(() => 'liberado', (erro: ErroDominio) => erro.detalhes?.motivo)).toBe('cota_free_esgotada');
    expect((await consumoDe(usuarioId)).filter((linha) => linha.reservado_ate === null)).toHaveLength(2);
  });

  it('ACESSO-33 a reserva vencida ainda confirma quando há vaga', async () => {
    const usuarioId = await criarAluno(proximoEmail());
    const vencida = await reservarCota({ usuarioId, recurso: correcao(), agora: new Date(Date.now() - 10 * MINUTO_MS) });
    await vencida?.confirmar();
    expect((await consumoDe(usuarioId)).map((linha) => linha.reservado_ate)).toEqual([null]);
  });
});
