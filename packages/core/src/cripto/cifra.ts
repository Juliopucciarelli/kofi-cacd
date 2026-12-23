import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';

// Formato: v1:<base64(iv de 12 bytes | tag de 16 bytes | texto cifrado)>, AES-256-GCM (NFR-008).
const PREFIXO = 'v1:';
const TAMANHO_IV = 12;
const TAMANHO_TAG = 16;

function exigirChave(chave: Buffer): void {
  if (chave.length !== 32) throw new Error('A chave de cifra precisa ter 32 bytes');
}

/** Cifra com IV aleatório: o mesmo texto gera um cifrado diferente a cada chamada (BASE-14). */
export function cifrar(texto: string, chave: Buffer): string {
  exigirChave(chave);
  const iv = randomBytes(TAMANHO_IV);
  const cifrador = createCipheriv('aes-256-gcm', chave, iv);
  const cifrado = Buffer.concat([cifrador.update(texto, 'utf8'), cifrador.final()]);
  return PREFIXO + Buffer.concat([iv, cifrador.getAuthTag(), cifrado]).toString('base64');
}

/** Decifra; texto alterado ou chave errada lançam erro, sem devolver texto (BASE-15). */
export function decifrar(cifrado: string, chave: Buffer): string {
  exigirChave(chave);
  if (!cifrado.startsWith(PREFIXO)) throw new Error('Texto cifrado em formato desconhecido');
  const bruto = Buffer.from(cifrado.slice(PREFIXO.length), 'base64');
  if (bruto.length < TAMANHO_IV + TAMANHO_TAG) throw new Error('Texto cifrado incompleto');
  const decifrador = createDecipheriv('aes-256-gcm', chave, bruto.subarray(0, TAMANHO_IV));
  decifrador.setAuthTag(bruto.subarray(TAMANHO_IV, TAMANHO_IV + TAMANHO_TAG));
  return Buffer.concat([decifrador.update(bruto.subarray(TAMANHO_IV + TAMANHO_TAG)), decifrador.final()]).toString('utf8');
}

/** HMAC-SHA256 em hex do CPF só com dígitos, para buscar sem decifrar. */
export function calcularHashBusca(cpfNormalizado: string, chave: string): string {
  return createHmac('sha256', chave).update(cpfNormalizado).digest('hex');
}

/** SHA-256 em hex do token do convite: o banco guarda só isto (ADMAUTH-17). */
export function hashTokenConvite(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Token aleatório de 32 bytes em base64url, que vai no link, e o hash que vai para o banco. */
export function gerarTokenConvite(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashTokenConvite(token) };
}
