import { formatarDataHora } from '@kofi/core';
import { UltimaImportacaoReq, UltimaImportacaoRes } from '@kofi/contracts';
import { ultimaImportacao } from '@kofi/db';
import { rotaAdmin } from '../rotas/rota';
import { garantirConcurso } from './concursos';

/** A última importação do tipo no concurso, com a data já em Brasília (ARVORE-25, ARVORE-26, IMPQ-18, IMPQ-19). */
export async function ultimaImportacaoDoTipo(concursoId: string, tipo: 'assuntos' | 'questoes' | 'conteudos'): Promise<UltimaImportacaoRes> {
  await garantirConcurso(concursoId);
  const importacao = await ultimaImportacao(concursoId, tipo);
  return { importacao: importacao && { ...importacao, criadaEm: formatarDataHora(importacao.criadaEm) } };
}

/** A rota GET da última importação do tipo, que a tela relê enquanto ela está em andamento (IMPQ-18, IMPQ-19, CONTEUDO-15). */
export function rotaDaUltimaImportacao(tipo: 'questoes' | 'conteudos') {
  return rotaAdmin({
    entrada: UltimaImportacaoReq,
    saida: UltimaImportacaoRes,
    executar: ({ entrada }) => ultimaImportacaoDoTipo(entrada.concursoId, tipo),
  });
}
