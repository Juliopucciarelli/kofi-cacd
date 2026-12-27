import { obterPrisma } from '../cliente.js';

/** O Markdown das apostilas do concurso com os códigos dados, para a prévia comparar com o envio (CONTEUDO-01). */
export async function listarApostilasParaComparar(concursoId: string, codigos: readonly string[]): Promise<Map<string, string>> {
  const linhas = await obterPrisma().conteudos.findMany({
    where: { concurso_id: concursoId, codigo: { in: [...codigos] } },
    select: { codigo: true, corpo_md: true },
  });
  return new Map(linhas.map(({ codigo, corpo_md }) => [codigo, corpo_md]));
}
