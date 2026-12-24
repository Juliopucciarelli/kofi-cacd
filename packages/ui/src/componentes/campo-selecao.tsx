'use client';

import { useFormContext } from 'react-hook-form';
import { CLASSES_CONTROLE, MolduraCampo } from '../primitivos/moldura-campo.js';

type OpcaoSelecao = { valor: string; rotulo: string };

type PropsCampoSelecao = {
  nome: string;
  rotulo: string;
  opcoes: OpcaoSelecao[];
  /** Chamado depois que o valor muda, além de atualizar o formulário. */
  aoMudar?: (valor: string) => void;
};

/** Escolha de uma opção numa lista curta (front-formularios-e-buscas.md §2: 5 a 15 opções). */
export function CampoSelecao({ nome, rotulo, opcoes, aoMudar }: PropsCampoSelecao) {
  const { register, getValues } = useFormContext();
  const campo = register(nome, { onChange: (evento: { target: { value: string } }) => aoMudar?.(evento.target.value) });
  // O valor inicial vai no próprio select para a opção já sair marcada no HTML do servidor.
  const inicial: unknown = getValues(nome);
  return (
    <MolduraCampo nome={nome} rotulo={rotulo}>
      {(atributos) => (
        <select {...atributos} defaultValue={typeof inicial === 'string' ? inicial : undefined} className={CLASSES_CONTROLE} {...campo}>
          {opcoes.map((opcao) => (
            <option key={opcao.valor} value={opcao.valor}>
              {opcao.rotulo}
            </option>
          ))}
        </select>
      )}
    </MolduraCampo>
  );
}
