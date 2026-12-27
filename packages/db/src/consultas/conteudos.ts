import { obterPrisma } from '../cliente.js';

/** Os subtópicos (nível 3) do Raio X do concurso, código → id, para ligar cada apostila ao dela (CONTEUDO-04). */
export async function lerReferenciasApostilas(concursoId: string): Promise<{ subtopicos: Map<string, string> }> {
  const subtopicos = await obterPrisma().assuntos.findMany({ where: { concurso_id: concursoId, nivel_arvore: 3 }, select: { id: true, codigo: true } });
  return { subtopicos: new Map(subtopicos.map(({ id, codigo }) => [codigo, id])) };
}

/** O Markdown das apostilas do concurso com os códigos dados, para a prévia comparar com o envio (CONTEUDO-01). */
export async function listarApostilasParaComparar(concursoId: string, codigos: readonly string[]): Promise<Map<string, string>> {
  const linhas = await obterPrisma().conteudos.findMany({
    where: { concurso_id: concursoId, codigo: { in: [...codigos] } },
    select: { codigo: true, corpo_md: true },
  });
  return new Map(linhas.map(({ codigo, corpo_md }) => [codigo, corpo_md]));
}
