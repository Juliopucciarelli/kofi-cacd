export const numero = 1;
// @ts-expect-error REQ-006 o tipo vem errado da biblioteca
export const texto: string = numero;
// eslint-disable-next-line no-console -- BASE-41 saída de diagnóstico
console.log(texto);
// eslint-disable-next-line no-console -- https://github.com/eslint/eslint/issues/1
console.log(numero);
