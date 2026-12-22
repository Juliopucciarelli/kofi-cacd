import { obterPrisma } from '@kofi/db';
import { definirCapturador } from '@kofi/integracoes';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { registrarEvento } from './registrar-evento';

afterEach(() => {
  definirCapturador(() => undefined);
});

describe('registrarEvento', () => {
  it('BASE-45 grava em eventos_produto o nome, o usuário, o concurso e os metadados', async () => {
    const prisma = obterPrisma();
    const usuario = await prisma.usuarios.create({ data: { email: 'evento45@kofi.test', nome: 'Aluno' } });
    const concurso = await prisma.concursos.create({ data: { sigla: 'EVT45', nome: 'Concurso' } });
    await registrarEvento('conta_criada', { usuarioId: usuario.id, concursoId: concurso.id, metadados: { origem: 'google' } });
    const eventos = await prisma.eventos_produto.findMany();
    expect(eventos).toHaveLength(1);
    expect(eventos[0]).toMatchObject({
      nome_evento: 'conta_criada',
      usuario_id: usuario.id,
      concurso_id: concurso.id,
      metadata_json: { origem: 'google' },
    });
  });

  it('BASE-46 se a gravação falha, quem chamou conclui normalmente e a falha vai ao Sentry', async () => {
    const capturar = vi.fn();
    definirCapturador(capturar);
    const prisma = obterPrisma();
    // A operação de quem chama é uma transação; o evento aponta para um usuário que não existe.
    const concurso = await prisma.$transaction(async (tx) => {
      const criado = await tx.concursos.create({ data: { sigla: 'EVT46', nome: 'Concurso' } });
      await expect(registrarEvento('conta_criada', { usuarioId: '0193f6a0-0000-7000-8000-00000000dead' })).resolves.toBeUndefined();
      return criado;
    });
    expect(await prisma.concursos.findUnique({ where: { id: concurso.id } })).not.toBeNull();
    expect(capturar).toHaveBeenCalledTimes(1);
    expect(capturar.mock.calls[0]?.[1]).toEqual({ extra: { evento: 'conta_criada' } });
    expect(await prisma.eventos_produto.count({ where: { usuario_id: '0193f6a0-0000-7000-8000-00000000dead' } })).toBe(0);
  });
});
