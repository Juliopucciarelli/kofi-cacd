import { z } from 'zod';

const opcional = z
  .string()
  .optional()
  .transform((valor) => (valor === '' ? undefined : valor));

function tem32BytesEmBase64(valor: string): boolean {
  try {
    return atob(valor).length === 32;
  } catch {
    return false;
  }
}

const base64De32Bytes = z.string().refine(tem32BytesEmBase64, { message: 'precisa ser base64 de 32 bytes' });

const AmbienteBase = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  SENTRY_DSN: opcional.pipe(z.url().optional()),
  CHAVE_CIFRA_DADOS: base64De32Bytes,
  CHAVE_HASH_CPF: z.string().min(32),
});

export const AmbienteWeb = AmbienteBase.extend({
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  GOOGLE_CLIENT_ID: opcional,
  GOOGLE_CLIENT_SECRET: opcional,
  // Primeiro admin (ADMAUTH-35 a ADMAUTH-39). Texto livre: um valor inválido não derruba a subida;
  // quem valida é o serviço, que registra o motivo e segue (ADMAUTH-37).
  ADMIN_EMAIL: opcional,
  ADMIN_SENHA: opcional,
  ADMIN_NOME: opcional,
  // E-mail (ADMAUTH-40 a ADMAUTH-42): sem uma das duas, o sistema sobe e recusa o convite.
  RESEND_API_KEY: opcional,
  EMAIL_REMETENTE: opcional,
});

export const AmbienteWorker = AmbienteBase;

export type AmbienteWeb = z.infer<typeof AmbienteWeb>;
export type AmbienteWorker = z.infer<typeof AmbienteWorker>;

/**
 * Valida as variáveis de ambiente. Na falha, a mensagem cita só os nomes das
 * variáveis, nunca os valores (BASE-09).
 */
export function lerAmbiente<S extends z.ZodType>(schema: S, env: Record<string, string | undefined>): z.infer<S> {
  const resultado = schema.safeParse(env);
  if (resultado.success) return resultado.data;
  const nomes = [...new Set(resultado.error.issues.map((problema) => String(problema.path[0])))].sort();
  throw new Error(`Variáveis de ambiente ausentes ou inválidas: ${nomes.join(', ')}`);
}
