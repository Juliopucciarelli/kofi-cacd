import { vi } from 'vitest';

/** O Radix mede menus e dicas com ResizeObserver, que o jsdom não tem. Chamar no beforeAll do teste. */
export function prepararRadixNoJsdom(): void {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
}
