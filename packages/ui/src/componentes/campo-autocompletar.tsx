'use client';

import { type KeyboardEvent, useId, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { CLASSES_CONTROLE, MolduraCampo } from '../primitivos/moldura-campo.js';
import { cn } from '../utilitarios/cn.js';

type OpcaoAutocompletar = { valor: string; rotulo: string };

type PropsCampoAutocompletar = {
  nome: string;
  rotulo: string;
  /** As opções que casam com o texto, filtradas por quem usa (no servidor, para listas do banco). */
  opcoes: OpcaoAutocompletar[];
  carregando?: boolean;
  /** Chamado ao focar e a cada mudança do texto. */
  aoDigitar: (texto: string) => void;
  /** Chamado com a opção escolhida, ou com null quando o texto muda depois da escolha. */
  aoEscolher?: (opcao: OpcaoAutocompletar | null) => void;
  /** O texto da lista sem opções, como "Nenhum subtópico encontrado.". */
  textoNenhuma: string;
  placeholder?: string;
};

/**
 * Escolha de uma opção de uma lista longa que se filtra pelo texto (combobox do WAI-ARIA 1.2;
 * front-formularios-e-buscas.md §1). Setas movem, Enter escolhe, Esc fecha. O formulário guarda o valor
 * escolhido em `nome`; editar o texto depois da escolha limpa o valor, e o formulário nunca guarda outra
 * opção que não a do campo.
 */
export function CampoAutocompletar({ nome, rotulo, opcoes, carregando = false, aoDigitar, aoEscolher, textoNenhuma, placeholder }: PropsCampoAutocompletar) {
  const { register, setValue, watch } = useFormContext();
  const idLista = useId();
  const [texto, setTexto] = useState('');
  const [aberta, setAberta] = useState(false);
  const [ativa, setAtiva] = useState(-1);
  const [escolhida, setEscolhida] = useState<OpcaoAutocompletar | null>(null);

  // O valor do formulário foi limpo por fora (como a troca da frente): o campo deixa a escolha e o texto.
  const valor: unknown = watch(nome);
  const [valorVisto, setValorVisto] = useState(valor);
  if (valor !== valorVisto) {
    setValorVisto(valor);
    if (!valor && escolhida) {
      setEscolhida(null);
      setTexto('');
    }
  }

  const escolher = (opcao: OpcaoAutocompletar) => {
    setEscolhida(opcao);
    setTexto(opcao.rotulo);
    setAberta(false);
    setValue(nome, opcao.valor, { shouldDirty: true, shouldValidate: true });
    aoEscolher?.(opcao);
  };

  const digitar = (novo: string) => {
    setTexto(novo);
    setAberta(true);
    setAtiva(-1);
    if (escolhida) {
      setEscolhida(null);
      setValue(nome, '', { shouldDirty: true });
      aoEscolher?.(null);
    }
    aoDigitar(novo);
  };

  const teclar = (evento: KeyboardEvent<HTMLInputElement>) => {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      setAberta(true);
      const passo = evento.key === 'ArrowDown' ? 1 : -1;
      setAtiva((atual) => Math.min(Math.max(atual + passo, 0), opcoes.length - 1));
    } else if (evento.key === 'Enter' && aberta && opcoes[ativa]) {
      evento.preventDefault();
      escolher(opcoes[ativa]);
    } else if (evento.key === 'Escape' && aberta) {
      evento.preventDefault();
      setAberta(false);
    }
  };

  const idOpcao = (indice: number) => `${idLista}-${indice}`;
  return (
    <MolduraCampo nome={nome} rotulo={rotulo}>
      {(atributos) => (
        <div className="relative">
          <input type="hidden" {...register(nome)} />
          <input
            {...atributos}
            type="text"
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={aberta}
            aria-controls={idLista}
            aria-activedescendant={aberta && ativa >= 0 ? idOpcao(ativa) : undefined}
            value={texto}
            placeholder={placeholder}
            onChange={(evento) => digitar(evento.target.value)}
            onFocus={() => {
              setAberta(true);
              aoDigitar(texto);
            }}
            onBlur={() => setAberta(false)}
            onKeyDown={teclar}
            className={cn(CLASSES_CONTROLE, 'w-full')}
          />
          {aberta && (
            <div className="absolute top-full right-0 left-0 z-30 mt-1 max-h-80 overflow-y-auto rounded-controle border border-borda bg-fundo shadow-flutuante">
              {carregando && opcoes.length === 0 ? (
                <p className="px-3 py-2 text-corpo text-texto-secundario">Carregando…</p>
              ) : opcoes.length === 0 ? (
                <p className="px-3 py-2 text-corpo text-texto-secundario">{textoNenhuma}</p>
              ) : null}
              <ul id={idLista} role="listbox" aria-label={rotulo}>
                {opcoes.map((opcao, indice) => (
                  <li
                    key={opcao.valor}
                    id={idOpcao(indice)}
                    role="option"
                    aria-selected={indice === ativa}
                    // O clique não tira o foco do campo antes de escolher.
                    onMouseDown={(evento) => evento.preventDefault()}
                    onClick={() => escolher(opcao)}
                    className={cn('cursor-pointer px-3 py-2 text-corpo text-texto', indice === ativa && 'bg-fundo-hover')}
                  >
                    {opcao.rotulo}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </MolduraCampo>
  );
}
