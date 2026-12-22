import { obterPrisma } from '../cliente.js';

const TIMEOUT_SAUDE_MS = 2000;

// BASE-51: qualquer falha ou demora acima do limite conta como banco indisponível.
export async function verificarBanco(): Promise<boolean> {
  let temporizador: NodeJS.Timeout | undefined;
  const limite = new Promise<false>((resolver) => {
    temporizador = setTimeout(() => resolver(false), TIMEOUT_SAUDE_MS);
  });
  const consulta = obterPrisma()
    .$queryRaw`SELECT 1`
    .then(() => true)
    .catch(() => false);
  try {
    return await Promise.race([consulta, limite]);
  } finally {
    clearTimeout(temporizador);
  }
}
