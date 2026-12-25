import type { UltimaImportacaoRes } from '@kofi/contracts';
import { ultimaImportacaoDoTipo } from '../importacao/ultima-importacao';

/** A última importação do Raio X do concurso (ARVORE-25, ARVORE-26). */
export function ultimaImportacaoRaioX(concursoId: string): Promise<UltimaImportacaoRes> {
  return ultimaImportacaoDoTipo(concursoId, 'assuntos');
}
