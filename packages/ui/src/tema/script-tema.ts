import { aplicarTema, CHAVE_TEMA, CONSULTA_ESCURO, lerPreferencia, resolverTema } from './tema.js';

/**
 * Script do <head>: aplica o tema antes da primeira pintura, sem piscar o claro (CASCA-49).
 * Usa as mesmas funções de tema.ts, copiadas como texto. localStorage bloqueado ou matchMedia
 * ausente caem em "sistema" e em claro.
 */
export const SCRIPT_TEMA = `(function () {
  var preferencia = 'sistema';
  try { preferencia = (${lerPreferencia.toString()})(localStorage.getItem(${JSON.stringify(CHAVE_TEMA)})); } catch (erro) {}
  var escuro = typeof matchMedia === 'function' && matchMedia(${JSON.stringify(CONSULTA_ESCURO)}).matches;
  (${aplicarTema.toString()})(document.documentElement, (${resolverTema.toString()})(preferencia, escuro));
})();`;
