// Raiz do core: roda no navegador. A cifra sai só por @kofi/core/cripto (usa node:crypto).
export { CODIGOS_ERRO, type CodigoErro, ErroDominio } from './erros.js';
export { gerarId } from './ids/gerar-id.js';
export {
  type ConsumoDaCota,
  type DecisaoAcesso,
  type DecisaoFinal,
  type EntradaAcesso,
  podeAcessar,
} from './acesso/pode-acessar.js';
export { RESERVA_IA_SEG } from './constantes.js';
export {
  limiteDaCota,
  type ChaveCota,
  type LicencasDoAluno,
  type MotivoRecusa,
  RECURSOS_ABERTOS,
  type Recurso,
} from './acesso/recursos.js';
