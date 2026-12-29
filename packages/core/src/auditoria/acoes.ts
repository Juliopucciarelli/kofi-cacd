/** Ações gravadas em `auditoria` (ADMAUTH-47), cada uma com o rótulo em português da tela (ADMAUTH-43). */
const ROTULOS_ACAO_AUDITORIA = {
  'admin.criado_por_ambiente': 'Administrador criado pela variável de ambiente',
  'admin.convite_criado': 'Convite criado',
  'admin.convite_aceito': 'Convite aceito',
  'admin.senha_redefinida': 'Senha redefinida',
  'admin.desativado': 'Administrador desativado',
  'admin.reativado': 'Administrador reativado',
  // Importação do Raio X (ARVORE-23). Os códigos seguem os já gravados; só o rótulo é do Raio X.
  'assuntos.importacao_iniciada': 'Importação do Raio X iniciada',
  'assuntos.importacao_concluida': 'Importação do Raio X concluída',
  'assuntos.importacao_falhou': 'Importação do Raio X falhou',
  // Exclusão em massa de nós do Raio X (ARVORE-39).
  'assuntos.excluido': 'Item do Raio X excluído',
  // Importação de questões (IMPQ-23).
  'questoes.importacao_iniciada': 'Importação de questões iniciada',
  'questoes.importacao_concluida': 'Importação de questões concluída',
  'questoes.importacao_falhou': 'Importação de questões falhou',
  // Gabarito trocado por uma reimportação (IMPQ-24).
  'questoes.gabarito_alterado': 'Gabarito alterado por importação',
  // Exclusão e movimento em massa de questões (ARVORE-48).
  'questoes.apagada': 'Questão apagada',
  'questoes.desativada': 'Questão desativada',
  'questoes.movida': 'Questão movida',
  // Importação de apostilas (CONTEUDO-23).
  'conteudos.importacao_iniciada': 'Importação de apostilas iniciada',
  'conteudos.importacao_concluida': 'Importação de apostilas concluída',
  'conteudos.importacao_falhou': 'Importação de apostilas falhou',
  // Apostila mantida pelo Admin (CONTEUDO-23).
  'conteudos.criado': 'Apostila criada',
  'conteudos.editado': 'Apostila editada',
  'conteudos.excluido': 'Apostila excluída',
  // Movimento em massa de apostilas (ARVORE-52).
  'conteudos.movido': 'Apostila movida',
  // Preços dos Passaportes e desconto do Pix do concurso (PLANOS-08).
  'planos.preco_alterado': 'Preço do plano alterado',
  'concursos.desconto_pix_alterado': 'Desconto do Pix alterado',
} as const;

export type AcaoAuditoria = keyof typeof ROTULOS_ACAO_AUDITORIA;

/** O rótulo da ação; uma ação gravada fora da lista aparece como está. */
export function rotuloDaAcao(acao: string): string {
  return Object.hasOwn(ROTULOS_ACAO_AUDITORIA, acao) ? ROTULOS_ACAO_AUDITORIA[acao as AcaoAuditoria] : acao;
}
