/**
 * Fábrica do mock de next/navigation para renderizar páginas fora do roteador do Next: o `redirect`
 * continua o de verdade e o `useRouter` não navega. Uso:
 * `vi.mock('next/navigation', async (original) => (await import('<caminho>/teste/navegacao')).semRoteador(original))`.
 */
export async function semRoteador(original: () => Promise<object>): Promise<object> {
  return { ...(await original()), useRouter: () => ({ replace: () => undefined, refresh: () => undefined }) };
}
