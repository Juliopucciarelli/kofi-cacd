import { describe, expect, it } from 'vitest';
import { obterPrisma } from '../cliente.ts';

describe('coluna assuntos.nome', () => {
  it('ARVORE-17 guarda o nome inteiro até 1000 caracteres e recusa o de 1001', async () => {
    const prisma = obterPrisma();
    const concurso = await prisma.concursos.create({ data: { sigla: 'NOME1000', nome: 'Concurso do nome longo' } });
    const nome = 'n'.repeat(1000);
    const criado = await prisma.assuntos.create({ data: { concurso_id: concurso.id, codigo: 'F1', nivel_arvore: 1, nome } });
    expect((await prisma.assuntos.findUniqueOrThrow({ where: { id: criado.id } })).nome).toBe(nome);
    await expect(prisma.assuntos.create({ data: { concurso_id: concurso.id, codigo: 'F2', nivel_arvore: 1, nome: `${nome}n` } })).rejects.toThrow();
  });
});
