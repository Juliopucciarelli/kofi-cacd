import { obterPrisma } from '@kofi/db';

/** Um arquivo .md de apostila do envio, com o Markdown dado. */
export function arquivoApostila(nome: string, conteudo = `# Apostila ${nome}\n\nTexto da apostila.`) {
  return { nome, conteudo };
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
