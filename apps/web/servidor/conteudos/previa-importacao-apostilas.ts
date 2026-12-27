import { analisarApostilas, lerEnvioApostilas, validarApostilas } from '@kofi/core';
import type { ImportacaoApostilasReq, PreviaImportacaoApostilasRes } from '@kofi/contracts';
import { lerReferenciasApostilas, listarApostilasParaComparar } from '@kofi/db';
import { garantirConcurso } from '../importacao/concursos';

/** Prévia da importação de apostilas: confere o envio e cada arquivo e compara com o banco, só com leituras (CONTEUDO-01 a CONTEUDO-07, N3). */
export async function previaImportacaoApostilas({ concursoId, arquivos }: ImportacaoApostilasReq): Promise<PreviaImportacaoApostilasRes> {
  await garantirConcurso(concursoId);
  const leitura = lerEnvioApostilas(arquivos);
  if (leitura.tipo === 'recusado') return leitura;

  const { validas, recusadas } = validarApostilas(leitura.linhas, await lerReferenciasApostilas(concursoId));
  const existentes = await listarApostilasParaComparar(
    concursoId,
    validas.map(({ codigo }) => codigo),
  );
  const analise = analisarApostilas(validas, existentes);
  return { tipo: 'previa', novas: analise.novas.length, alteradas: analise.alteradas.length, iguais: analise.iguais, porTrilha: analise.porTrilha, recusadas };
}
