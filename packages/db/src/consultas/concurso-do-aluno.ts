import { obterPrisma } from '../cliente.js';

/** O concurso escolhido do aluno, ou `null` quando ele ainda não escolheu (CHECKOUT-01, CHECKOUT-04). */
export async function lerConcursoEscolhido(usuarioId: string): Promise<string | null> {
  const usuario = await obterPrisma().usuarios.findUnique({ where: { id: usuarioId }, select: { concurso_escolhido_id: true } });
  return usuario?.concurso_escolhido_id ?? null;
}

/** Os concursos que o aluno pode escolher: só os ativos, em ordem alfabética de nome (CHECKOUT-02, Q13). */
export async function listarConcursosAtivos(): Promise<{ id: string; nome: string }[]> {
  const concursos = await obterPrisma().concursos.findMany({ where: { status: 'ativo' }, select: { id: true, nome: true } });
  return concursos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

/**
 * Grava o concurso escolhido só se o aluno ainda não tem um: a escolha é de mão única e nenhuma função a troca
 * (CHECKOUT-04, CHECKOUT-06, AD-021). `false` quando já havia concurso gravado.
 */
export async function gravarConcursoEscolhido(usuarioId: string, concursoId: string): Promise<boolean> {
  const { count } = await obterPrisma().usuarios.updateMany({
    where: { id: usuarioId, concurso_escolhido_id: null },
    data: { concurso_escolhido_id: concursoId, updated_at: new Date() },
  });
  return count === 1;
}
