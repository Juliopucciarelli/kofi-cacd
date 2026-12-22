import { criarLogger } from '@kofi/integracoes';

/** Logger do web; as chaves sensíveis saem como [REDACTED] (BASE-41). */
export const logger = criarLogger('web');
