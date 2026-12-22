import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './gerado/prisma/client.js';

const TIMEOUT_CONEXAO_MS = 5000;

let cliente: PrismaClient | undefined;

// Criado na primeira chamada, para ler DATABASE_URL depois que testes e apps a definem.
export function obterPrisma(): PrismaClient {
  if (cliente) return cliente;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL não definida');
  cliente = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: url,
      connectionTimeoutMillis: TIMEOUT_CONEXAO_MS,
      // O adapter envia Date sem fuso; com a sessão em UTC, o Postgres lê o instante certo,
      // seja qual for o TimeZone do servidor (o local é America/Sao_Paulo).
      options: '-c TimeZone=UTC',
    }),
  });
  return cliente;
}

export async function encerrarPrisma(): Promise<void> {
  const atual = cliente;
  cliente = undefined;
  await atual?.$disconnect();
}
