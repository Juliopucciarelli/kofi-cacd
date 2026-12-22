import pg from 'pg';
import { describe, expect, it } from 'vitest';
import { limparBase, trocarBase } from './base-teste.ts';

const endereco = new URL(process.env.DATABASE_URL_TEST ?? '');

describe('limpeza da base de teste', () => {
  it('BASE-53 recusa limpar uma conexão que não aponta para kofi_test, sem apagar nada', async () => {
    // A base "postgres" existe em todo servidor; a checagem só faz SELECT antes de recusar.
    await expect(limparBase(trocarBase(endereco, 'postgres'))).rejects.toThrow(
      'a conexão aponta para "postgres", não para kofi_test',
    );
  });

  it('BASE-54 aplica as migrations em kofi_test antes dos testes', async () => {
    const cliente = new pg.Client({ connectionString: endereco.href });
    await cliente.connect();
    try {
      const migracoes = await cliente.query<{ nome: string }>(
        'SELECT migration_name AS nome FROM _prisma_migrations WHERE finished_at IS NOT NULL ORDER BY migration_name',
      );
      expect(migracoes.rows.map((linha) => linha.nome)).toContain('0_init');
    } finally {
      await cliente.end();
    }
  });
});
