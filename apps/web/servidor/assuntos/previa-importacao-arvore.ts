import { analisarCsvArvore, ErroDominio, LIMITE_ARQUIVO_IMPORTACAO_BYTES, lerCsvArvore } from '@kofi/core';
import type { ImportacaoArvoreReq, PreviaImportacaoArvoreRes } from '@kofi/contracts';
import { listarAssuntosDoConcurso, listarConcursos } from '@kofi/db';

/**
 * Corpo aceito pelas rotas da importação: o CSV de até 25 MB vai dentro de um JSON, e o escape das aspas
 * de um CSV todo entre aspas quase dobra o tamanho. O limite de 25 MB do arquivo é conferido na leitura (ARVORE-15).
 */
export const LIMITE_CORPO_IMPORTACAO_BYTES = 3 * LIMITE_ARQUIVO_IMPORTACAO_BYTES;

/** Recusa o concurso que não está cadastrado. */
export async function garantirConcurso(concursoId: string): Promise<void> {
  const concursos = await listarConcursos();
  if (!concursos.some((concurso) => concurso.id === concursoId)) throw new ErroDominio('nao_encontrado');
}

/** Prévia da importação: lê o CSV e compara com o banco, sem gravar nada (ARVORE-02, ARVORE-03, ARVORE-15). */
export async function previaImportacaoArvore({ concursoId, conteudo }: Pick<ImportacaoArvoreReq, 'concursoId' | 'conteudo'>): Promise<PreviaImportacaoArvoreRes> {
  await garantirConcurso(concursoId);
  const leitura = lerCsvArvore(conteudo);
  if (leitura.tipo === 'recusado') return leitura;

  const analise = analisarCsvArvore(leitura.linhas, await listarAssuntosDoConcurso(concursoId));
  return {
    tipo: 'previa',
    novos: analise.novos.length,
    alterados: analise.alterados.length,
    iguais: analise.iguais,
    paisDeduzidos: analise.paisDeduzidos,
    ausentes: analise.ausentes,
    porFaixa: analise.porFaixa,
    recusadas: analise.recusadas,
  };
}
