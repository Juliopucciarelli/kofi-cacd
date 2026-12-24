import type { CatalogoMensagens } from '../../../packages/ui/src/mensagens/catalogo.ts';

export const catalogo = {
  nao_autenticado: { tipo: 'erro', texto: 'a' },
  sem_permissao: { tipo: 'erro', texto: 'a' },
  entrada_invalida: { tipo: 'erro', texto: 'a' },
  limite_excedido: { tipo: 'erro', texto: 'a' },
  erro_interno: { tipo: 'erro', texto: 'a' },
  falha_rede: { tipo: 'erro', texto: 'a' },
  erro_inesperado: { tipo: 'erro', texto: 'a' },
  sem_acesso: { tipo: 'erro', texto: 'a' },
  credenciais_invalidas: { tipo: 'erro', texto: 'a' },
  acesso_bloqueado: { tipo: 'erro', texto: 'a' },
  conta_desativada: { tipo: 'erro', texto: 'a' },
  email_ja_cadastrado: { tipo: 'erro', texto: 'a' },
  email_nao_configurado: { tipo: 'erro', texto: 'a' },
  falha_envio_email: { tipo: 'erro', texto: 'a' },
  convite_invalido: { tipo: 'erro', texto: 'a' },
  link_invalido: { tipo: 'erro', texto: 'a' },
  ultimo_admin_ativo: { tipo: 'erro', texto: 'a' },
  nao_encontrado: { tipo: 'erro', texto: 'a' },
  sessao_outro_dispositivo: { tipo: 'erro', texto: 'a' },
  importacao_em_andamento: { tipo: 'erro', texto: 'a' },
} as const satisfies CatalogoMensagens;
