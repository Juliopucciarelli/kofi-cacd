import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { describe, expect, it } from 'vitest';
import { obterPrisma } from '../cliente.ts';
import { gravarDadosFiscais, lerDadosFiscais } from './usuarios.ts';

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const chaves = { cifra: randomBytes(32), hashCpf: 'chave-de-teste-do-hash-do-cpf-0123456789' };
const dados = { cpf: '123.456.789-09', nomeFiscal: 'Ana Teste', cep: '70000-000', enderecoNumero: '1500', telefone: '61999990000' };

async function criarUsuario(email: string): Promise<string> {
  const usuario = await obterPrisma().usuarios.create({ data: { email, nome: 'Ana Teste' } });
  return usuario.id;
}

async function linhaFiscal(usuarioId: string) {
  const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await cliente.connect();
  try {
    const resultado = await cliente.query<Record<string, string | null>>(
      'SELECT cpf_ciphertext, cep, endereco_numero, telefone FROM dados_fiscais_usuario WHERE usuario_id = $1',
      [usuarioId],
    );
    return resultado.rows[0] ?? {};
  } finally {
    await cliente.end();
  }
}

describe('dados fiscais', () => {
  it('BASE-16 o id criado pela camada @kofi/db é um UUID versão 7', async () => {
    const concurso = await obterPrisma().concursos.create({ data: { sigla: 'V7', nome: 'Teste de id' } });
    expect(concurso.id).toMatch(UUID_V7);
    expect(await criarUsuario('v7@kofi.test')).toMatch(UUID_V7);
  });

  it('BASE-14 grava CPF, CEP, número e telefone cifrados e lê o valor original', async () => {
    const usuarioId = await criarUsuario('fiscal@kofi.test');
    await gravarDadosFiscais(usuarioId, dados, chaves);
    const gravada = await linhaFiscal(usuarioId);
    for (const [coluna, claro] of [
      ['cpf_ciphertext', '12345678909'],
      ['cep', dados.cep],
      ['endereco_numero', dados.enderecoNumero],
      ['telefone', dados.telefone],
    ] as const) {
      expect(gravada[coluna], coluna).toMatch(/^v1:/);
      expect(gravada[coluna], coluna).not.toContain(claro);
    }
    expect(await lerDadosFiscais(usuarioId, chaves)).toEqual({ ...dados, cpf: '12345678909' });
  });

  it('BASE-14 gera um cifrado diferente a cada gravação do mesmo valor', async () => {
    const usuarioId = await criarUsuario('regravar@kofi.test');
    await gravarDadosFiscais(usuarioId, dados, chaves);
    const primeira = await linhaFiscal(usuarioId);
    await gravarDadosFiscais(usuarioId, dados, chaves);
    const segunda = await linhaFiscal(usuarioId);
    expect(segunda.cpf_ciphertext).not.toBe(primeira.cpf_ciphertext);
    expect(segunda.cep).not.toBe(primeira.cep);
  });

  it('BASE-14 o banco recusa CPF, CEP ou número em claro gravados por SQL direto', async () => {
    const usuarioId = await criarUsuario('sql@kofi.test');
    const cliente = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await cliente.connect();
    try {
      await expect(
        cliente.query(
          "INSERT INTO dados_fiscais_usuario (usuario_id, cpf_ciphertext, cpf_hash_busca, nome_fiscal, cep, endereco_numero) VALUES ($1, '12345678909', repeat('a', 64), 'Ana', '70000000', '1500')",
          [usuarioId],
        ),
      ).rejects.toMatchObject({ code: '23514', constraint: 'ck_dados_fiscais_cifrados' });
    } finally {
      await cliente.end();
    }
  });
});
