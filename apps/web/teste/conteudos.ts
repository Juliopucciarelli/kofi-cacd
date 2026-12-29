import { obterPrisma } from '@kofi/db';

/** Um arquivo .md de apostila do envio, com o Markdown dado. */
export function arquivoApostila(nome: string, conteudo = `# Apostila ${nome}\n\nTexto da apostila.`) {
  return { nome, conteudo };
}

type ApostilaTeste = { codigo: string; titulo?: string; trilha?: 'iniciante' | 'avancado'; status?: 'rascunho' | 'publicado' | 'arquivado' };

/** Grava as apostilas dadas no concurso, direto no banco, para os testes da lista. */
export async function criarApostilas(concursoId: string, apostilas: readonly ApostilaTeste[]): Promise<void> {
  await obterPrisma().conteudos.createMany({
    data: apostilas.map(({ codigo, titulo = `Apostila ${codigo}`, trilha = 'iniciante', status = 'publicado' }) => ({
      concurso_id: concursoId,
      codigo,
      titulo,
      trilha,
      status,
      corpo_md: `# ${titulo}\n`,
    })),
  });
}

/**
 * Um concurso com o Raio X dado: cada frente (nível 1) com um item (nível 2) e os subtópicos (nível 3) dela.
 * Devolve o concurso e o id de cada frente e de cada subtópico, pelo código.
 */
export async function criarConcursoComFrentes(sigla: string, frentes: Record<string, readonly string[]>) {
  const prisma = obterPrisma();
  const { id: concursoId } = await prisma.concursos.create({ data: { sigla, nome: `Concurso ${sigla}` }, select: { id: true } });
  const ids: Record<string, string> = {};
  for (const [codigoFrente, subtopicos] of Object.entries(frentes)) {
    const frente = await prisma.assuntos.create({ data: { concurso_id: concursoId, codigo: codigoFrente, nivel_arvore: 1, nome: `Frente ${codigoFrente}` } });
    const item = await prisma.assuntos.create({
      data: { concurso_id: concursoId, codigo: `${codigoFrente}.1`, nivel_arvore: 2, nome: `Item de ${codigoFrente}`, pai_id: frente.id },
    });
    ids[codigoFrente] = frente.id;
    for (const codigo of subtopicos) {
      const subtopico = await prisma.assuntos.create({
        data: { concurso_id: concursoId, codigo, nivel_arvore: 3, nome: `Subtópico ${codigo}`, pai_id: item.id, faixa_incidencia_ref: 'A' },
      });
      ids[codigo] = subtopico.id;
    }
  }
  return { concursoId, ids };
}

/** Grava as apostilas dadas ligadas a um subtópico; devolve o id de cada uma, pelo código. */
export async function criarApostilasNoSubtopico(concursoId: string, subtopicoId: string, apostilas: readonly ApostilaTeste[]): Promise<Record<string, string>> {
  await criarApostilas(concursoId, apostilas);
  await ligarApostilas(concursoId, Object.fromEntries(apostilas.map(({ codigo }) => [codigo, subtopicoId])));
  const linhas = await obterPrisma().conteudos.findMany({ where: { concurso_id: concursoId, codigo: { in: apostilas.map(({ codigo }) => codigo) } }, select: { id: true, codigo: true } });
  return Object.fromEntries(linhas.map(({ id, codigo }) => [codigo, id]));
}

/** Liga cada apostila do concurso, pelo código, ao subtópico dado. */
export async function ligarApostilas(concursoId: string, vinculos: Record<string, string>): Promise<void> {
  const prisma = obterPrisma();
  const apostilas = await prisma.conteudos.findMany({ where: { concurso_id: concursoId, codigo: { in: Object.keys(vinculos) } }, select: { id: true, codigo: true } });
  await prisma.conteudo_assuntos.createMany({ data: apostilas.map(({ id, codigo }) => ({ conteudo_id: id, assunto_id: vinculos[codigo] ?? '' })) });
}

/** Quantas linhas há nas tabelas que a importação de apostilas poderia tocar. */
export async function contarTabelasDaImportacaoDeApostilas() {
  const prisma = obterPrisma();
  const [conteudos, conteudoAssuntos, importacoes, auditoria] = await Promise.all([
    prisma.conteudos.count(),
    prisma.conteudo_assuntos.count(),
    prisma.importacoes.count(),
    prisma.auditoria.count(),
  ]);
  return { conteudos, conteudoAssuntos, importacoes, auditoria };
}
