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
