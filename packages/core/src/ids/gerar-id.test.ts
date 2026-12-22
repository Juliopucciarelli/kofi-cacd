import { describe, expect, it } from 'vitest';
import { gerarId } from './gerar-id.ts';

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('gerarId', () => {
  it('BASE-16 gera um UUID versão 7 com a variante da RFC 9562', () => {
    for (let vez = 0; vez < 200; vez += 1) expect(gerarId()).toMatch(UUID_V7);
  });

  it('BASE-16 grava os milissegundos nos 48 primeiros bits', () => {
    const agora = Date.UTC(2026, 11, 21, 12, 0, 0, 123);
    const id = gerarId(agora);
    expect(parseInt(id.replaceAll('-', '').slice(0, 12), 16)).toBe(agora);
  });

  it('BASE-16 ordena por tempo de criação e não repete', () => {
    const ids = [gerarId(1_000), gerarId(2_000), gerarId(3_000)];
    expect([...ids].sort()).toEqual(ids);
    expect(new Set(Array.from({ length: 1000 }, () => gerarId())).size).toBe(1000);
  });
});
