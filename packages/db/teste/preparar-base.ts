import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { NOME_BASE_TESTE, criarBaseSeFaltar, exigirBaseDeTeste, urlBaseSombra } from './base-teste.ts';

const PASTA_DB = fileURLToPath(new URL('..', import.meta.url));
const CLI_PRISMA = fileURLToPath(new URL('../node_modules/prisma/build/index.js', import.meta.url));

// globalSetup do projeto "integracao": a checagem do nome vem antes de qualquer conexão.
export default async function prepararBase(): Promise<void> {
  const endereco = exigirBaseDeTeste(process.env.DATABASE_URL_TEST);
  await criarBaseSeFaltar(endereco, NOME_BASE_TESTE);
  await criarBaseSeFaltar(endereco, 'kofi_test_shadow');
  execFileSync(process.execPath, [CLI_PRISMA, 'migrate', 'deploy'], {
    cwd: PASTA_DB,
    env: { ...process.env, DATABASE_URL: endereco.href, SHADOW_DATABASE_URL: urlBaseSombra(endereco) },
    stdio: 'pipe',
  });
}
