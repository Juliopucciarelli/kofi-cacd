/** Chaves cujo valor nunca sai em log nem no Sentry, em qualquer nível (BASE-41, BASE-42). */
export const CHAVES_SENSIVEIS = [
  'senha',
  'password',
  'cpf',
  'cep',
  'telefone',
  'endereco_numero',
  'email',
  'token',
  'cookie',
  'authorization',
  'texto_resposta',
  'corpo',
  // E-mails de convite e redefinição: o link leva o token (ADMAUTH-46).
  'html',
  'link',
  'token_hash',
  // Tokens OAuth do Google, nos nomes do Google e do Better Auth (AUTH-21).
  'access_token',
  'refresh_token',
  'id_token',
  'accesstoken',
  'refreshtoken',
  'idtoken',
] as const;

export const REDIGIDO = '[REDACTED]';

const sensiveis = new Set<string>(CHAVES_SENSIVEIS);

/** Copia o valor trocando, em qualquer profundidade, o valor das chaves sensíveis por [REDACTED]. */
export function redigir(valor: unknown, vistos = new WeakSet<object>()): unknown {
  if (valor === null || typeof valor !== 'object') return valor;
  if (vistos.has(valor)) return '[Circular]';
  vistos.add(valor);
  if (Array.isArray(valor)) return valor.map((item) => redigir(item, vistos));
  if (valor instanceof Error) return valor;
  return Object.fromEntries(
    Object.entries(valor).map(([chave, item]) => [
      chave,
      sensiveis.has(chave.toLowerCase()) ? REDIGIDO : redigir(item, vistos),
    ]),
  );
}
