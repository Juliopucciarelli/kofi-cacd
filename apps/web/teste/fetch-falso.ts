import { vi } from 'vitest';

/** Troca o fetch global por um que sempre responde este JSON. Devolve o espião, para ler as chamadas. */
export function responderFetch(corpo: unknown, status = 200) {
  const espiao = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => Response.json(corpo, { status }));
  vi.stubGlobal('fetch', espiao);
  return espiao;
}

/** O primeiro envio ao espião: a URL, o método e o corpo JSON lido. */
export function envioFeito(espiao: ReturnType<typeof responderFetch>): [string | undefined, string | undefined, unknown] {
  const [url, init] = espiao.mock.calls[0] ?? [];
  return [url, init?.method, JSON.parse(String(init?.body))];
}
