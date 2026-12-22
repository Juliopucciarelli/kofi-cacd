/**
 * UUID versão 7 (RFC 9562): 48 bits com os milissegundos desde 1970, versão 7, variante 10
 * e o resto aleatório. Usado em inserts por SQL e seeds; o Prisma gera o v7 sozinho com
 * `@default(uuid(7))` (BASE-16, AD-001).
 */
export function gerarId(agora: number = Date.now()): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let ms = agora;
  for (let indice = 5; indice >= 0; indice -= 1) {
    bytes[indice] = ms % 256;
    ms = Math.floor(ms / 256);
  }
  bytes[6] = 0x70 | ((bytes[6] ?? 0) & 0x0f);
  bytes[8] = 0x80 | ((bytes[8] ?? 0) & 0x3f);
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
