import { analisarCsvRaioX, lerCsvRaioX } from '@kofi/core';
import type { ImportacaoReq, PreviaImportacaoRaioXRes } from '@kofi/contracts';
import { listarAssuntosDoConcurso } from '@kofi/db';
import { garantirConcurso } from '../importacao/concursos';

/** Prévia da importação: lê o CSV e compara com o banco, sem gravar nada (ARVORE-02, ARVORE-03, ARVORE-15). */
export async function previaImportacaoRaioX({ concursoId, conteudo }: Pick<ImportacaoReq, 'concursoId' | 'conteudo'>): Promise<PreviaImportacaoRaioXRes> {
  await garantirConcurso(concursoId);
  const leitura = lerCsvRaioX(conteudo);
  if (leitura.tipo === 'recusado') return leitura;

  const analise = analisarCsvRaioX(leitura.linhas, await listarAssuntosDoConcurso(concursoId));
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
