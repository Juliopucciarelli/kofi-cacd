import { obterPrisma } from '@kofi/db';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { register } from '../../instrumentation';
import { criarUsuarioTeste } from '../../teste/fabricas';
import { usarAmbienteWebDeTeste } from '../../teste/sessao';
import { verificarSenha } from '../auth/senha';
import { logger } from '../log';
import { garantirPrimeiroAdmin } from './garantir-primeiro-admin';

const SENHA = 'senha-do-primeiro-admin-1';
const admins = () => obterPrisma().usuarios.findMany({ where: { papel: 'admin' }, include: { contas: true } });

/** O que foi para o log nesta chamada, como texto, para procurar a senha. */
function espiarLog() {
  const chamadas = [vi.spyOn(logger, 'warn'), vi.spyOn(logger, 'info'), vi.spyOn(logger, 'error')];
  return () => JSON.stringify(chamadas.flatMap((espiao) => espiao.mock.calls));
}

beforeEach(async () => {
  // Cada caso começa sem nenhum admin.
  await obterPrisma().usuarios.deleteMany({ where: { papel: 'admin' } });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('primeiro admin pelas variáveis de ambiente', () => {
  it('ADMAUTH-35 sem admin e com ADMIN_EMAIL e ADMIN_SENHA válidos, a subida do web cria um admin ativo com a senha em Argon2id', async () => {
    usarAmbienteWebDeTeste();
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    vi.stubEnv('ADMIN_EMAIL', 'Primeiro@Kofi.test');
    vi.stubEnv('ADMIN_SENHA', SENHA);
    vi.stubEnv('ADMIN_NOME', 'Ana Primeira');

    await register();

    const [admin, ...outros] = await admins();
    expect(outros).toEqual([]);
    expect([admin?.email, admin?.nome, admin?.ativo, admin?.papel]).toEqual(['primeiro@kofi.test', 'Ana Primeira', true, 'admin']);
    const hash = admin?.contas[0]?.password ?? '';
    expect(hash).toMatch(/^\$argon2id\$/);
    expect(await verificarSenha({ hash, password: SENHA })).toBe(true);
  });

  it('ADMAUTH-35 sem ADMIN_NOME, o nome é "Administrador"', async () => {
    expect(await garantirPrimeiroAdmin({ ADMIN_EMAIL: 'semnome@kofi.test', ADMIN_SENHA: SENHA })).toBe('criado');
    expect((await admins())[0]?.nome).toBe('Administrador');
  });

  it('ADMAUTH-36 com um admin já existente, as variáveis são ignoradas', async () => {
    await criarUsuarioTeste({ email: 'ja-existe@kofi.test', senha: SENHA, papel: 'admin' });
    expect(await garantirPrimeiroAdmin({ ADMIN_EMAIL: 'outro@kofi.test', ADMIN_SENHA: SENHA })).toBe('ja_existe');
    expect((await admins()).map(({ email }) => email)).toEqual(['ja-existe@kofi.test']);
  });

  describe('ADMAUTH-37 valores inválidos: não cria, registra o motivo sem a senha e segue', () => {
    const casos: [string, Record<string, string>][] = [
      ['senha com 11 caracteres', { ADMIN_EMAIL: 'curta@kofi.test', ADMIN_SENHA: 'onze-caract' }],
      ['senha com 129 caracteres', { ADMIN_EMAIL: 'longa@kofi.test', ADMIN_SENHA: 'x'.repeat(129) }],
      ['e-mail sem formato de e-mail', { ADMIN_EMAIL: 'nao-e-email', ADMIN_SENHA: SENHA }],
    ];

    it.each(casos)('ADMAUTH-37 %s', async (_caso, variaveis) => {
      const log = espiarLog();
      expect(await garantirPrimeiroAdmin(variaveis)).toBe('invalido');
      expect(await admins()).toEqual([]);
      expect(logger.warn).toHaveBeenCalledWith({ motivo: expect.any(String) }, 'primeiro admin não criado');
      expect(log()).not.toContain(variaveis.ADMIN_SENHA);
    });

    it('ADMAUTH-37 e-mail que já é de um aluno', async () => {
      const { usuarioId } = await criarUsuarioTeste({ email: 'aluna@kofi.test', senha: 'senha-da-aluna-12', papel: 'aluno' });
      const log = espiarLog();
      expect(await garantirPrimeiroAdmin({ ADMIN_EMAIL: 'aluna@kofi.test', ADMIN_SENHA: SENHA })).toBe('invalido');
      expect(await admins()).toEqual([]);
      expect((await obterPrisma().usuarios.findUniqueOrThrow({ where: { id: usuarioId } })).papel).toBe('aluno');
      expect(logger.warn).toHaveBeenCalledWith({ motivo: 'ADMIN_EMAIL já é de um aluno' }, 'primeiro admin não criado');
      expect(log()).not.toContain(SENHA);
    });

    it('ADMAUTH-37 a subida do web segue normalmente com um valor inválido', async () => {
      usarAmbienteWebDeTeste();
      vi.stubEnv('NEXT_RUNTIME', 'nodejs');
      vi.stubEnv('ADMIN_EMAIL', 'nao-e-email');
      vi.stubEnv('ADMIN_SENHA', SENHA);
      await expect(register()).resolves.toBeUndefined();
      expect(await admins()).toEqual([]);
    });
  });

  it('ADMAUTH-38 duas instâncias subindo ao mesmo tempo criam um único admin', async () => {
    const variaveis = { ADMIN_EMAIL: 'concorrente@kofi.test', ADMIN_SENHA: SENHA };
    const resultados = await Promise.all([garantirPrimeiroAdmin(variaveis), garantirPrimeiroAdmin(variaveis)]);
    expect(resultados.sort()).toEqual(['criado', 'ja_existe']);
    expect((await admins()).map(({ email }) => email)).toEqual(['concorrente@kofi.test']);
  });

  it('ADMAUTH-39 sem ADMIN_EMAIL ou sem ADMIN_SENHA, sobe sem criar admin e sem erro', async () => {
    expect(await garantirPrimeiroAdmin({})).toBe('sem_variaveis');
    expect(await garantirPrimeiroAdmin({ ADMIN_EMAIL: 'so-email@kofi.test' })).toBe('sem_variaveis');
    expect(await garantirPrimeiroAdmin({ ADMIN_SENHA: SENHA })).toBe('sem_variaveis');
    expect(await admins()).toEqual([]);

    usarAmbienteWebDeTeste();
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');
    // O caso é "sem as variáveis": um .env local com ADMIN_* não pode decidir o resultado.
    vi.stubEnv('ADMIN_EMAIL', undefined);
    vi.stubEnv('ADMIN_SENHA', undefined);
    vi.stubEnv('ADMIN_NOME', undefined);
    await expect(register()).resolves.toBeUndefined();
    expect(await admins()).toEqual([]);
  });

  it('ADMAUTH-47 o admin criado pela variável de ambiente grava a auditoria sem ator e sem a senha', async () => {
    await garantirPrimeiroAdmin({ ADMIN_EMAIL: 'auditado@kofi.test', ADMIN_SENHA: SENHA, ADMIN_NOME: 'Bruno' });
    const [admin] = await admins();
    const linhas = await obterPrisma().auditoria.findMany({ where: { entidade_id: admin?.id } });
    expect(linhas).toHaveLength(1);
    expect(linhas[0]).toMatchObject({
      ator_id: null,
      acao: 'admin.criado_por_ambiente',
      entidade: 'usuarios',
      antes_json: null,
      depois_json: { email: 'auditado@kofi.test', nome: 'Bruno', ativo: true },
      ip_address: null,
    });
    expect(JSON.stringify(linhas)).not.toContain(SENHA);
  });
});
