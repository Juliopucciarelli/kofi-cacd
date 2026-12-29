import { describe, expect, it } from 'vitest';
import { montarOferta, mostrarUpgrade, passaporteAtivo } from './oferta.js';

const PLANOS = [
  { codigo: 'PASSAPORTE_INICIANTE', precoCentavos: 100_000, ativo: true },
  { codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 126_000, ativo: true },
  { codigo: 'AVULSO_DISCURSIVAS', precoCentavos: 50_000, ativo: true },
];

describe('passaporte ativo e botão Upgrade', () => {
  it('CHECKOUT-07 sem Passaporte, ou só com avulso, o aluno vê o Upgrade', () => {
    expect(passaporteAtivo([])).toBeNull();
    expect(passaporteAtivo([{ codigo: 'AVULSO_DISCURSIVAS' }])).toBeNull();
    expect(mostrarUpgrade(null)).toBe(true);
  });

  it('CHECKOUT-07 com o Iniciante, o aluno vê o Upgrade', () => {
    expect(passaporteAtivo([{ codigo: 'PASSAPORTE_INICIANTE' }])).toBe('PASSAPORTE_INICIANTE');
    expect(mostrarUpgrade('PASSAPORTE_INICIANTE')).toBe(true);
  });

  it('CHECKOUT-08 com o Avançado (mesmo junto do Iniciante), o aluno não vê o Upgrade', () => {
    expect(passaporteAtivo([{ codigo: 'PASSAPORTE_INICIANTE' }, { codigo: 'PASSAPORTE_AVANCADO' }])).toBe('PASSAPORTE_AVANCADO');
    expect(mostrarUpgrade('PASSAPORTE_AVANCADO')).toBe(false);
  });
});

describe('oferta do modal', () => {
  it('CHECKOUT-10 sem Passaporte, a oferta tem os 2, Iniciante e Avançado, sem aviso', () => {
    expect(montarOferta({ ativo: null, planos: PLANOS, descontoPontosBase: 0 })).toEqual({
      passaportes: [
        { codigo: 'PASSAPORTE_INICIANTE', precoCentavos: 100_000, precoPixCentavos: 100_000 },
        { codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 126_000, precoPixCentavos: 126_000 },
      ],
      avisoUpgradeProporcional: false,
    });
  });

  it('CHECKOUT-11 com o Iniciante, só o Avançado pelo preço cheio e o aviso do upgrade proporcional', () => {
    expect(montarOferta({ ativo: 'PASSAPORTE_INICIANTE', planos: PLANOS, descontoPontosBase: 1000 })).toEqual({
      passaportes: [{ codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 126_000, precoPixCentavos: 113_400 }],
      avisoUpgradeProporcional: true,
    });
  });

  it('CHECKOUT-12 o preço do Pix sai do preço cheio menos o desconto, pela regra de PLANOS-03', () => {
    const { passaportes } = montarOferta({ ativo: null, planos: [{ codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 107_880, ativo: true }], descontoPontosBase: 725 });
    expect(passaportes).toEqual([{ codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 107_880, precoPixCentavos: 100_059 }]);
  });

  it('CHECKOUT-15 Passaporte sem preço ou inativo fica de fora; sem nenhum, a oferta é vazia', () => {
    const planos = [
      { codigo: 'PASSAPORTE_INICIANTE', precoCentavos: null, ativo: true },
      { codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 126_000, ativo: false },
    ];
    expect(montarOferta({ ativo: null, planos, descontoPontosBase: 0 }).passaportes).toEqual([]);
    expect(montarOferta({ ativo: null, planos: [], descontoPontosBase: 0 }).passaportes).toEqual([]);
  });

  it('CHECKOUT-16 nenhum avulso e nenhum Passaporte que o aluno tem entra na oferta', () => {
    expect(montarOferta({ ativo: 'PASSAPORTE_AVANCADO', planos: PLANOS, descontoPontosBase: 0 }).passaportes).toEqual([]);
    const codigos = montarOferta({ ativo: 'PASSAPORTE_INICIANTE', planos: PLANOS, descontoPontosBase: 0 }).passaportes.map((p) => p.codigo);
    expect(codigos).toEqual(['PASSAPORTE_AVANCADO']);
    expect(montarOferta({ ativo: null, planos: PLANOS, descontoPontosBase: 0 }).passaportes.map((p) => p.codigo)).not.toContain('AVULSO_DISCURSIVAS');
  });
});
