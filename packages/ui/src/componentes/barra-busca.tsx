'use client';

import { Search, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { CLASSES_CONTROLE } from '../primitivos/moldura-campo.js';
import { cn } from '../utilitarios/cn.js';

const ESPERA_MS = 300;
const MINIMO_LETRAS = 2;

type PropsBarraBusca = {
  rotulo: string;
  /** O termo que está na URL. */
  valor: string;
  /** Chamado 300 ms depois da última tecla, com o termo de 2 letras ou mais, ou vazio para tirar a busca. */
  aoBuscar: (termo: string) => void;
  /** O número de resultados, lido por leitor de tela quando muda ("38 apostilas encontradas"). */
  resultado?: string;
  placeholder?: string;
};

/** Busca da página (front-formularios-e-buscas.md §3): lupa, "Limpar busca", Esc limpa e `/` foca. */
export function BarraBusca({ rotulo, valor, aoBuscar, resultado, placeholder }: PropsBarraBusca) {
  const id = useId();
  const campo = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState(valor);
  // A URL mudou por fora (voltar, "Limpar filtros"): o campo passa a mostrar o termo dela.
  const [valorVisto, setValorVisto] = useState(valor);
  if (valor !== valorVisto) {
    setValorVisto(valor);
    setTexto(valor);
  }

  useEffect(() => {
    const termo = texto.trim();
    if (termo === valor || (termo.length > 0 && termo.length < MINIMO_LETRAS)) return;
    const espera = setTimeout(() => aoBuscar(termo), ESPERA_MS);
    return () => clearTimeout(espera);
  }, [texto, valor, aoBuscar]);

  useEffect(() => {
    const focar = (evento: KeyboardEvent) => {
      const alvo = evento.target as HTMLElement | null;
      const digitando = alvo?.closest('input, textarea, select, [contenteditable="true"]');
      if (evento.key !== '/' || digitando) return;
      evento.preventDefault();
      campo.current?.focus();
    };
    document.addEventListener('keydown', focar);
    return () => document.removeEventListener('keydown', focar);
  }, []);

  const limpar = () => {
    setTexto('');
    // O campo pode ter termo que a URL ainda não mostra (digitado, ou a URL atrasada): limpa os dois.
    if (valor !== '' || texto.trim() !== '') aoBuscar('');
    campo.current?.focus();
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-corpo font-semibold text-texto">
        {rotulo}
      </label>
      <div className="relative">
        <Search aria-hidden strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-texto-apagado" />
        <input
          ref={campo}
          id={id}
          type="search"
          value={texto}
          placeholder={placeholder}
          onChange={(evento) => setTexto(evento.target.value)}
          onKeyDown={(evento) => {
            if (evento.key === 'Escape') {
              evento.preventDefault();
              limpar();
            }
          }}
          className={cn(CLASSES_CONTROLE, 'w-full px-10 [&::-webkit-search-cancel-button]:hidden')}
        />
        {texto !== '' && (
          <button
            type="button"
            aria-label="Limpar busca"
            onClick={limpar}
            className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-controle text-texto-secundario hover:bg-fundo-hover focus-visible:outline-2 focus-visible:outline-primaria"
          >
            <X aria-hidden strokeWidth={1.75} className="size-5" />
          </button>
        )}
      </div>
      {resultado !== undefined && (
        <p aria-live="polite" className="text-meta text-texto-secundario">
          {resultado}
        </p>
      )}
    </div>
  );
}
