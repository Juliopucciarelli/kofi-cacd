'use client';

import { UltimaImportacaoRes } from '@kofi/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiCliente } from '../../../../cliente/api-cliente';

/** Enquanto a importação está em andamento, a tela relê a última a cada 2 s (ARVORE-25, IMPQ-18, ADMIMP-03). */
const INTERVALO_MS = 2000;

/** O rótulo e o selo de cada status da importação. */
export const STATUS = {
  em_andamento: { rotulo: 'Em andamento', variante: 'aviso' },
  concluida: { rotulo: 'Concluída', variante: 'sucesso' },
  falhou: { rotulo: 'Falhou', variante: 'perigo' },
} as const;

/** A chave da consulta da última importação do tipo no concurso, que a confirmação manda reler. */
export const chaveDaUltimaImportacao = (tipo: string, concursoId: string) => [tipo, 'importacao', 'ultima', concursoId] as const;

export type OpcoesUltimaImportacao = {
  /** A chave da consulta, por tipo de importação. */
  tipo: string;
  concursoId: string;
  urlUltima: string;
  inicial: UltimaImportacaoRes;
};

/**
 * A última importação do concurso, relida a cada 2 s enquanto está em andamento. A faixa da página e o
 * acompanhamento do modal usam a mesma chave, então um só intervalo relê as duas (ADMIMP-03, ADMIMP-04).
 */
export function useUltimaImportacao({ tipo, concursoId, urlUltima, inicial }: OpcoesUltimaImportacao) {
  const { data } = useQuery({
    queryKey: chaveDaUltimaImportacao(tipo, concursoId),
    queryFn: () => apiCliente(`${urlUltima}?concursoId=${encodeURIComponent(concursoId)}`, { esquema: UltimaImportacaoRes }),
    initialData: inicial,
    // O dado inicial acabou de vir do servidor: a primeira releitura é a do intervalo, não a da montagem.
    staleTime: INTERVALO_MS,
    refetchInterval: (consulta) => (consulta.state.data?.importacao?.status === 'em_andamento' ? INTERVALO_MS : false),
  });
  return data.importacao;
}
