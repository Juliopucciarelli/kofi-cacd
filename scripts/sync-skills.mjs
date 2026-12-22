// Copia as skills canônicas de .agents/skills (Antigravity) para .claude/skills (Claude Code).
// Uso: node scripts/sync-skills.mjs
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const origem = join(process.cwd(), '.agents', 'skills');
const destino = join(process.cwd(), '.claude', 'skills');

if (!existsSync(origem)) {
  console.error('Pasta .agents/skills não encontrada. Rode na raiz do repositório.');
  process.exit(1);
}
mkdirSync(destino, { recursive: true });

for (const skill of readdirSync(origem, { withFileTypes: true })) {
  if (!skill.isDirectory()) continue;
  const alvo = join(destino, skill.name);
  rmSync(alvo, { recursive: true, force: true });
  cpSync(join(origem, skill.name), alvo, { recursive: true });
  console.log(`✓ ${skill.name}`);
}
