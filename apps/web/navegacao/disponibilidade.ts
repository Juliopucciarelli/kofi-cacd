import type { ChaveNavegacao } from './itens';

/** Páginas abertas a quem não entrou. O resto é área logada (negação por padrão). */
export const ROTAS_PUBLICAS: readonly string[] = ['/', '/admin/entrar', '/admin/redefinir-senha', '/termos', '/privacidade', '/reembolso'];

/** Páginas públicas com parte variável no fim: o link do convite leva o token (ADMAUTH-01). */
export const PREFIXOS_PUBLICOS: readonly string[] = ['/admin/convite/'];

/** Lista única do que já tem tela. Cada feature acrescenta a sua chave aqui (CASCA-08, CASCA-14). */
export const DISPONIVEIS: ReadonlySet<ChaveNavegacao> = new Set(['inicio', 'admin-admins', 'admin-auditoria', 'admin-raiox', 'admin-questoes', 'admin-conteudos', 'admin-planos']);

/** Só o que está disponível aparece no menu e na barra superior. */
export function visiveis<T extends { chave: ChaveNavegacao }>(lista: readonly T[], disponiveis = DISPONIVEIS): T[] {
  return lista.filter((item) => disponiveis.has(item.chave));
}
