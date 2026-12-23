import { iniciarObservabilidade } from './servidor/observabilidade';

/**
 * O Next chama register uma vez ao subir o servidor. Ambiente inválido derruba o start (BASE-09).
 * Só no runtime Node o primeiro admin é criado: o Prisma não roda no Edge, e o import fica dentro
 * da condição para o bundle do Edge não levá-lo (ADMAUTH-35).
 */
export function register(): Promise<void> | void {
  const ambiente = iniciarObservabilidade(process.env);
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    return import('./servidor/admins/garantir-primeiro-admin').then(async ({ garantirPrimeiroAdmin }) => {
      await garantirPrimeiroAdmin(ambiente);
    });
  }
}
