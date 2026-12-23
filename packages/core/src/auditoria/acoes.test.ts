import { describe, expect, it } from 'vitest';
import { rotuloDaAcao } from './acoes.ts';

describe('rotuloDaAcao', () => {
  it('ADMAUTH-43 cada uma das seis ações tem o rótulo em português da tela', () => {
    expect(
      [
        'admin.convite_criado',
        'admin.convite_aceito',
        'admin.desativado',
        'admin.reativado',
        'admin.senha_redefinida',
        'admin.criado_por_ambiente',
      ].map(rotuloDaAcao),
    ).toEqual([
      'Convite criado',
      'Convite aceito',
      'Administrador desativado',
      'Administrador reativado',
      'Senha redefinida',
      'Administrador criado pela variável de ambiente',
    ]);
  });

  it('ADMAUTH-43 uma ação fora da lista aparece como foi gravada', () => {
    expect(rotuloDaAcao('outra.acao')).toBe('outra.acao');
  });
});
