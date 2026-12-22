import { iniciarObservabilidade } from './servidor/observabilidade';

// O Next chama register uma vez ao subir o servidor. Ambiente inválido derruba o start (BASE-09).
export function register(): void {
  iniciarObservabilidade(process.env);
}
