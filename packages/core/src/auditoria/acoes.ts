/** Ações gravadas em `auditoria` (ADMAUTH-47), cada uma com o rótulo em português da tela (ADMAUTH-43). */
const ROTULOS_ACAO_AUDITORIA = {
  'admin.criado_por_ambiente': 'Administrador criado pela variável de ambiente',
  'admin.convite_criado': 'Convite criado',
  'admin.convite_aceito': 'Convite aceito',
  'admin.senha_redefinida': 'Senha redefinida',
  'admin.desativado': 'Administrador desativado',
  'admin.reativado': 'Administrador reativado',
  // Importação da árvore do edital (ARVORE-23).
  'assuntos.importacao_iniciada': 'Importação da árvore iniciada',
  'assuntos.importacao_concluida': 'Importação da árvore concluída',
  'assuntos.importacao_falhou': 'Importação da árvore falhou',
} as const;

export type AcaoAuditoria = keyof typeof ROTULOS_ACAO_AUDITORIA;

/** O rótulo da ação; uma ação gravada fora da lista aparece como está. */
export function rotuloDaAcao(acao: string): string {
  return Object.hasOwn(ROTULOS_ACAO_AUDITORIA, acao) ? ROTULOS_ACAO_AUDITORIA[acao as AcaoAuditoria] : acao;
}
