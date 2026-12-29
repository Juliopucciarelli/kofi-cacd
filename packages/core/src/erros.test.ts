import { describe, expect, it } from 'vitest';
import { CODIGOS_ERRO, ErroDominio } from './erros.ts';

describe('ErroDominio', () => {
  it.each(Object.entries(CODIGOS_ERRO))('BASE-37 %s leva o status e a mensagem da lista', (codigo, { status, mensagem }) => {
    const erro = new ErroDominio(codigo as keyof typeof CODIGOS_ERRO, { motivo: 'x' });
    expect([erro.codigo, erro.status, erro.message, erro.detalhes]).toEqual([codigo, status, mensagem, { motivo: 'x' }]);
    expect(erro).toBeInstanceOf(Error);
  });

  it('BASE-40 a lista fechada tem os cinco códigos iniciais e os que as features acrescentam', () => {
    expect(Object.keys(CODIGOS_ERRO).sort()).toEqual([
      'acesso_bloqueado',
      'apostila_caractere_nulo',
      'apostila_fora_utf8',
      'apostila_ja_existe',
      'apostila_ja_lida',
      'apostila_sem_titulo',
      'concurso_ja_escolhido',
      'conta_desativada',
      'convite_invalido',
      'credenciais_invalidas',
      'email_ja_cadastrado',
      'email_nao_configurado',
      'entrada_invalida',
      'erro_interno',
      'falha_envio_email',
      'importacao_apostilas_em_andamento',
      'importacao_em_andamento',
      'limite_excedido',
      'link_invalido',
      'nao_autenticado',
      'nao_encontrado',
      'sem_acesso',
      'sem_permissao',
      'sessao_outro_dispositivo',
      'ultimo_admin_ativo',
    ]);
  });
});
