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

  it('ARVORE-23 as ações da importação do Raio X têm os rótulos da tela de auditoria', () => {
    expect(['assuntos.importacao_iniciada', 'assuntos.importacao_concluida', 'assuntos.importacao_falhou'].map(rotuloDaAcao)).toEqual([
      'Importação do Raio X iniciada',
      'Importação do Raio X concluída',
      'Importação do Raio X falhou',
    ]);
  });

  it('IMPQ-23 as ações da importação de questões têm os rótulos da tela de auditoria', () => {
    expect(['questoes.importacao_iniciada', 'questoes.importacao_concluida', 'questoes.importacao_falhou'].map(rotuloDaAcao)).toEqual([
      'Importação de questões iniciada',
      'Importação de questões concluída',
      'Importação de questões falhou',
    ]);
  });

  it('IMPQ-24 o gabarito trocado pela importação aparece como "Gabarito alterado por importação"', () => {
    expect(rotuloDaAcao('questoes.gabarito_alterado')).toBe('Gabarito alterado por importação');
  });

  it('CONTEUDO-23 as ações das apostilas têm os rótulos da tela de auditoria', () => {
    expect(
      ['conteudos.importacao_iniciada', 'conteudos.importacao_concluida', 'conteudos.importacao_falhou', 'conteudos.criado', 'conteudos.editado', 'conteudos.excluido'].map(rotuloDaAcao),
    ).toEqual([
      'Importação de apostilas iniciada',
      'Importação de apostilas concluída',
      'Importação de apostilas falhou',
      'Apostila criada',
      'Apostila editada',
      'Apostila excluída',
    ]);
  });

  it('PLANOS-08 a mudança do preço cheio aparece na auditoria como "Preço do plano alterado"', () => {
    expect(rotuloDaAcao('planos.preco_alterado')).toBe('Preço do plano alterado');
  });

  it('PLANOS-08 a mudança do desconto do Pix aparece na auditoria como "Desconto do Pix alterado"', () => {
    expect(rotuloDaAcao('concursos.desconto_pix_alterado')).toBe('Desconto do Pix alterado');
  });

  it('ADMAUTH-43 uma ação fora da lista aparece como foi gravada', () => {
    expect(rotuloDaAcao('outra.acao')).toBe('outra.acao');
  });
});
