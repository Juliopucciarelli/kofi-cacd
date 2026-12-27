'use client';

import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { CLASSES_CONTROLE, MolduraCampo } from '../primitivos/moldura-campo.js';

type OpcaoSelecao = { valor: string; rotulo: string };

type PropsCampoSelecao = {
  nome: string;
  rotulo: string;
  opcoes: OpcaoSelecao[];
  /** Chamado depois que o valor muda, além de atualizar o formulário. */
  aoMudar?: (valor: string) => void;
  /** Para listas longas (mais de 15 opções, ou vindas do banco): um campo acima filtra as opções pelo texto. */
  comBusca?: boolean;
  /** Primeira opção, de valor vazio, enquanto nada foi escolhido ("Escolha o subtópico"). */
  textoNenhuma?: string;
};

const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Escolha de uma opção numa lista (front-formularios-e-buscas.md §1: 5 a 15 opções; com `comBusca`, mais). */
export function CampoSelecao({ nome, rotulo, opcoes, aoMudar, comBusca = false, textoNenhuma }: PropsCampoSelecao) {
  const { register, getValues, watch } = useFormContext();
  const [busca, setBusca] = useState('');
  const campo = register(nome, { onChange: (evento: { target: { value: string } }) => aoMudar?.(evento.target.value) });
  // O valor inicial vai no próprio select para a opção já sair marcada no HTML do servidor.
  const inicial: unknown = getValues(nome);
  const escolhido: unknown = comBusca ? watch(nome) : undefined;
  const termo = semAcento(busca.trim());
  // A opção escolhida fica sempre na lista, para o select não mostrar outra que não é a do formulário.
  const visiveis = termo === '' ? opcoes : opcoes.filter((opcao) => opcao.valor === escolhido || semAcento(opcao.rotulo).includes(termo));
  return (
    <MolduraCampo nome={nome} rotulo={rotulo}>
      {(atributos) => (
        <>
          {comBusca && (
            <input
              type="search"
              aria-label={`Filtrar: ${rotulo}`}
              placeholder="Digite para filtrar a lista"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
              className={CLASSES_CONTROLE}
            />
          )}
          <select {...atributos} defaultValue={typeof inicial === 'string' ? inicial : undefined} className={CLASSES_CONTROLE} {...campo}>
            {textoNenhuma !== undefined && <option value="">{textoNenhuma}</option>}
            {visiveis.map((opcao) => (
              <option key={opcao.valor} value={opcao.valor}>
                {opcao.rotulo}
              </option>
            ))}
          </select>
        </>
      )}
    </MolduraCampo>
  );
}
