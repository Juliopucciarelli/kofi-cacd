'use client';

import { X } from 'lucide-react';
import { useId } from 'react';
import { CLASSES_CONTROLE } from '../primitivos/moldura-campo.js';
import { Botao } from './botao.js';

type OpcaoFiltro = { valor: string; rotulo: string };

type Filtro = {
  nome: string;
  rotulo: string;
  /** O texto da opção sem filtro ("Todas"). */
  rotuloTodos: string;
  opcoes: OpcaoFiltro[];
  /** O valor que está na URL, ou null sem filtro. */
  valor: string | null;
  aoMudar: (valor: string | null) => void;
};

/** Um filtro ativo, que sai no X (front-formularios-e-buscas.md §4). */
function ChipFiltro({ rotulo, aoRemover }: { rotulo: string; aoRemover: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-controle bg-fundo-destaque py-0.5 pr-0.5 pl-2 text-meta font-semibold text-texto">
      {rotulo}
      <button
        type="button"
        aria-label={`Remover filtro ${rotulo}`}
        onClick={aoRemover}
        className="flex size-7 items-center justify-center rounded-controle text-texto-secundario hover:bg-fundo-hover focus-visible:outline-2 focus-visible:outline-primaria"
      >
        <X aria-hidden strokeWidth={1.75} className="size-4" />
      </button>
    </span>
  );
}

function CampoFiltro({ filtro }: { filtro: Filtro }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-corpo font-semibold text-texto">
        {filtro.rotulo}
      </label>
      <select id={id} value={filtro.valor ?? ''} onChange={(evento) => filtro.aoMudar(evento.target.value || null)} className={CLASSES_CONTROLE}>
        <option value="">{filtro.rotuloTodos}</option>
        {filtro.opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.rotulo}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Filtros logo abaixo da busca: cada um aplica na hora, os ativos aparecem como `ChipFiltro` e "Limpar
 * filtros" tira todos (front-formularios-e-buscas.md §4).
 */
export function BarraFiltros({ filtros, aoLimpar }: { filtros: Filtro[]; aoLimpar: () => void }) {
  const ativos = filtros.flatMap((filtro) => {
    const opcao = filtro.opcoes.find(({ valor }) => valor === filtro.valor);
    return opcao ? [{ filtro, rotulo: `${filtro.rotulo}: ${opcao.rotulo}` }] : [];
  });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-4">
        {filtros.map((filtro) => (
          <CampoFiltro key={filtro.nome} filtro={filtro} />
        ))}
      </div>
      {ativos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {ativos.map(({ filtro, rotulo }) => (
            <ChipFiltro key={filtro.nome} rotulo={rotulo} aoRemover={() => filtro.aoMudar(null)} />
          ))}
          <Botao variante="fantasma" onClick={aoLimpar}>
            Limpar filtros
          </Botao>
        </div>
      )}
    </div>
  );
}
