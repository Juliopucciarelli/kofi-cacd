// `pnpm db:seed`: semeia a base de DATABASE_URL. Lê o .env da raiz quando existe.
import { existsSync } from 'node:fs';
import { encerrarPrisma, obterPrisma } from '../cliente.js';
import { semear } from './semear.js';

const arquivoEnv = new URL('../../../../.env', import.meta.url);
if (existsSync(arquivoEnv)) process.loadEnvFile(arquivoEnv);

try {
  await semear(obterPrisma());
  process.stdout.write('Seed concluído.\n');
} finally {
  await encerrarPrisma();
}
