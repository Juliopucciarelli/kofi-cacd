// Regra do tema claro e escuro (AD-009), usada pelo script do <head> e pelo menu da conta.
// As três funções não leem nada de fora delas: o script-tema.ts as copia como texto para o <head>.

export type PreferenciaTema = 'claro' | 'escuro' | 'sistema';
export type Tema = 'claro' | 'escuro';

/** Onde a escolha fica guardada no navegador. */
export const CHAVE_TEMA = 'kofi-tema';
export const CONSULTA_ESCURO = '(prefers-color-scheme: dark)';

/** A escolha salva; ausente ou inválida vale "sistema". */
export function lerPreferencia(valor: string | null): PreferenciaTema {
  return valor === 'claro' || valor === 'escuro' || valor === 'sistema' ? valor : 'sistema';
}

/** O tema que vale: o escolhido, ou o do sistema operacional quando a escolha é "sistema". */
export function resolverTema(preferencia: PreferenciaTema, sistemaEscuro: boolean): Tema {
  if (preferencia !== 'sistema') return preferencia;
  return sistemaEscuro ? 'escuro' : 'claro';
}

/** Põe o tema no <html>: `data-tema` para os tokens e `color-scheme` para os controles nativos. */
export function aplicarTema(raiz: HTMLElement, tema: Tema): void {
  raiz.dataset.tema = tema;
  raiz.style.colorScheme = tema === 'escuro' ? 'dark' : 'light';
}
