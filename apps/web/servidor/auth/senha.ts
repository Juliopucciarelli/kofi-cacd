import { hash, verify } from '@node-rs/argon2';

// Argon2id (Algorithm.Argon2id = 2; o enum do pacote é const e não atravessa isolatedModules),
// com os parâmetros do exemplo oficial do Better Auth (BASE-18).
const OPCOES = { algorithm: 2, memoryCost: 65536, timeCost: 3, parallelism: 4, outputLen: 32 } as const;

export function hashSenha(senha: string): Promise<string> {
  return hash(senha, OPCOES);
}

export function verificarSenha({ hash: hashGuardado, password }: { hash: string; password: string }): Promise<boolean> {
  return verify(hashGuardado, password, OPCOES);
}
