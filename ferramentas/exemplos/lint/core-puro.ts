import { randomUUID } from 'node:crypto';

export function novoCodigo(): string {
  return randomUUID();
}
