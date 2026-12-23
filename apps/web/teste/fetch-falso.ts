import { vi } from 'vitest';

/** Troca o fetch global por um que sempre responde este JSON. Devolve o espião, para ler as chamadas. */
export function responderFetch(corpo: unknown, status = 200) {
  const espiao = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json(corpo, { status }));
  vi.stubGlobal('fetch', espiao);
  return espiao;
}
