/**
 * Substituto de `next/headers` nos testes de página: `vi.mock('next/headers', () => import('<este arquivo>'))`.
 * O caso de teste define os cabeçalhos da requisição com `usarCabecalhos`.
 */
let atuais = new Headers();

export async function headers(): Promise<Headers> {
  return atuais;
}

export function usarCabecalhos(cabecalhos: Headers): void {
  atuais = cabecalhos;
}
