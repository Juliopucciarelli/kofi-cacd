import { afterAll, beforeAll } from 'vitest';
import { encerrarPrisma } from '../src/cliente.ts';
import { exigirBaseDeTeste, limparBase, urlBaseSombra } from './base-teste.ts';

// setupFile do projeto "integracao": roda em cada arquivo, antes dos imports do teste.
const endereco = exigirBaseDeTeste(process.env.DATABASE_URL_TEST);
process.env.DATABASE_URL = endereco.href;
process.env.SHADOW_DATABASE_URL = urlBaseSombra(endereco);

beforeAll(async () => {
  await limparBase(endereco.href);
});

afterAll(async () => {
  await encerrarPrisma();
});
