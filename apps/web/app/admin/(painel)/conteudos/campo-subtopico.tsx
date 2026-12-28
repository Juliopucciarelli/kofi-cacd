'use client';

import { SubtopicosRes } from '@kofi/contracts';
import { CampoAutocompletar, chaveDoErro, useFeedback } from '@kofi/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { apiCliente } from '../../../../cliente/api-cliente';

const ESPERA_MS = 300;

/** O subtópico escolhido, com a frente dele, para a troca da frente saber se ele fica (ADMIMP-13). */
export type SubtopicoEscolhido = { valor: string; rotulo: string; frenteId: string };

type PropsCampoSubtopico = {
  concursoId: string;
  /** A frente escolhida no formulário, ou vazio para todas. */
  frenteId: string;
  aoEscolher: (escolhido: SubtopicoEscolhido | null) => void;
};

/**
 * O campo "Subtópico" da "Nova apostila": ao focar e 300 ms depois da última tecla, busca no servidor até 20
 * subtópicos do concurso, da frente escolhida e com o texto digitado, e mostra "<código> · <nome>" (ADMIMP-11).
 */
export function CampoSubtopico({ concursoId, frenteId, aoEscolher }: PropsCampoSubtopico) {
  const feedback = useFeedback();
  const [texto, setTexto] = useState<string | null>(null);
  const [termo, setTermo] = useState('');

  useEffect(() => {
    if (texto === null) return;
    const espera = setTimeout(() => setTermo(texto.trim()), ESPERA_MS);
    return () => clearTimeout(espera);
  }, [texto]);

  const busca = new URLSearchParams({ concursoId, ...(frenteId ? { frenteId } : {}), ...(termo ? { q: termo } : {}) });
  const { data, isFetching, error } = useQuery({
    queryKey: ['subtopicos', concursoId, frenteId, termo],
    queryFn: () => apiCliente(`/api/v1/admin/conteudos/subtopicos?${busca}`, { esquema: SubtopicosRes }),
    // Só busca depois que o Admin foca o campo; enquanto a nova chega, a lista anterior fica.
    enabled: texto !== null,
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (error) feedback.erro(chaveDoErro(error));
  }, [error, feedback]);

  const itens = data?.itens ?? [];
  const opcoes = itens.map(({ id, codigo, nome }) => ({ valor: id, rotulo: `${codigo} · ${nome}` }));
  return (
    <CampoAutocompletar
      nome="subtopicoId"
      rotulo="Subtópico"
      placeholder="Digite o código ou parte do nome"
      opcoes={opcoes}
      carregando={isFetching}
      aoDigitar={setTexto}
      textoNenhuma="Nenhum subtópico encontrado."
      aoEscolher={(opcao) => {
        const item = opcao && itens.find(({ id }) => id === opcao.valor);
        aoEscolher(opcao && item ? { ...opcao, frenteId: item.frenteId } : null);
      }}
    />
  );
}
