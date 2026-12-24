import { obterPrisma } from '@kofi/db';

/** Um concurso e um Admin novos para cada teste do job de importação, com o prefixo na sigla. */
export async function criarConcursoEAdmin(prefixo: string): Promise<{ concursoId: string; adminId: string }> {
  const prisma = obterPrisma();
  const sufixo = Math.random().toString(36).slice(2, 8);
  const concurso = await prisma.concursos.create({ data: { sigla: `${prefixo}${sufixo}`, nome: `Concurso ${sufixo}` } });
  const admin = await prisma.usuarios.create({ data: { email: `admin-${prefixo.toLowerCase()}-${sufixo}@kofi.test`, nome: 'Admin', papel: 'admin' } });
  return { concursoId: concurso.id, adminId: admin.id };
}
