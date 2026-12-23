/** Ações gravadas em `auditoria` (ADMAUTH-47). O rótulo de cada uma, para a tela, nasce com a tela da auditoria. */
export type AcaoAuditoria =
  | 'admin.criado_por_ambiente'
  | 'admin.convite_criado'
  | 'admin.convite_aceito'
  | 'admin.senha_redefinida'
  | 'admin.desativado'
  | 'admin.reativado';
