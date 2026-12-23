import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { calcularHashBusca, cifrar, decifrar, gerarTokenConvite, hashTokenConvite } from './cifra.ts';

const chave = randomBytes(32);

describe('cifra AES-256-GCM', () => {
  it('BASE-14 decifra para o valor original', () => {
    for (const valor of ['12345678909', '01310-100', '1500 apto 12', '+55 61 99999-0000', 'ção']) {
      expect(decifrar(cifrar(valor, chave), chave)).toBe(valor);
    }
  });

  it('BASE-14 gera um cifrado diferente a cada gravação do mesmo valor, sem o texto em claro', () => {
    const primeiro = cifrar('12345678909', chave);
    const segundo = cifrar('12345678909', chave);
    expect(primeiro).not.toBe(segundo);
    expect(primeiro).toMatch(/^v1:[A-Za-z0-9+/]+=*$/);
    expect(primeiro).not.toContain('12345678909');
  });

  it('BASE-15 falha com erro quando o texto cifrado foi alterado', () => {
    const cifrado = cifrar('12345678909', chave);
    const bruto = Buffer.from(cifrado.slice(3), 'base64');
    bruto[bruto.length - 1] = (bruto[bruto.length - 1] ?? 0) ^ 1;
    expect(() => decifrar(`v1:${bruto.toString('base64')}`, chave)).toThrow();
  });

  it('BASE-15 falha com erro quando a chave está errada', () => {
    const cifrado = cifrar('12345678909', chave);
    expect(() => decifrar(cifrado, randomBytes(32))).toThrow();
  });

  it('BASE-15 falha com erro para formato desconhecido, cifrado incompleto ou chave sem 32 bytes', () => {
    expect(() => decifrar('12345678909', chave)).toThrow();
    expect(() => decifrar('v1:AAAA', chave)).toThrow();
    expect(() => cifrar('x', randomBytes(16))).toThrow();
  });

  it('BASE-14 calcula o mesmo hash de busca para o mesmo CPF e outro para outra chave', () => {
    const hash = calcularHashBusca('12345678909', 'chave-a');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(calcularHashBusca('12345678909', 'chave-a')).toBe(hash);
    expect(calcularHashBusca('12345678909', 'chave-b')).not.toBe(hash);
  });
});

describe('token do convite', () => {
  it('ADMAUTH-17 gera token de 32 bytes em base64url, diferente a cada convite, e guarda só o SHA-256', () => {
    const primeiro = gerarTokenConvite();
    const segundo = gerarTokenConvite();
    expect(primeiro.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(primeiro.token).not.toBe(segundo.token);
    expect(primeiro.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(primeiro.hash).toBe(hashTokenConvite(primeiro.token));
    expect(primeiro.hash).not.toContain(primeiro.token);
  });
});
