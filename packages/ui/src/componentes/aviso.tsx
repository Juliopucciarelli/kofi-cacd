'use client';

import { cva } from 'class-variance-authority';
import { CircleCheck, CircleExclamationPoint, Info, type LucideIcon, TriangleExclamationPoint, X } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';

type TipoAviso = 'informacao' | 'sucesso' | 'aviso' | 'perigo';

const ICONES: Record<TipoAviso, LucideIcon> = { informacao: Info, sucesso: CircleCheck, aviso: TriangleExclamationPoint, perigo: CircleExclamationPoint };

const estilos = cva('flex gap-3 rounded-cartao border p-4 text-corpo', {
  variants: {
    tipo: {
      informacao: 'border-informacao bg-informacao-suave',
      sucesso: 'border-sucesso bg-sucesso-suave',
      aviso: 'border-aviso bg-aviso-suave',
      perigo: 'border-perigo bg-perigo-suave',
    },
  },
});

const COR_ICONE: Record<TipoAviso, string> = {
  informacao: 'text-informacao',
  sucesso: 'text-sucesso',
  aviso: 'text-aviso',
  perigo: 'text-perigo',
};

type PropsAviso = {
  tipo: TipoAviso;
  titulo: string;
  children: ReactNode;
  acao?: { rotulo: string; href: string };
  dispensavel?: boolean;
};

/** Aviso fixo no topo da área a que se refere (front-feedback.md §3). A dispensa vale até a página abrir de novo. */
export function Aviso({ tipo, titulo, children, acao, dispensavel = false }: PropsAviso) {
  const [dispensado, setDispensado] = useState(false);
  if (dispensado) return null;
  const Icone = ICONES[tipo];
  return (
    <div className={estilos({ tipo })} data-tipo={tipo}>
      <Icone aria-hidden strokeWidth={1.75} className={`size-5 shrink-0 ${COR_ICONE[tipo]}`} />
      <div className="flex-1">
        <p className="font-semibold text-texto">{titulo}</p>
        <div className="text-texto-secundario">{children}</div>
        {acao && (
          <Link href={acao.href} className="mt-2 inline-block font-semibold text-primaria underline">
            {acao.rotulo}
          </Link>
        )}
      </div>
      {dispensavel && (
        <button type="button" aria-label="Fechar" onClick={() => setDispensado(true)} className="flex size-11 shrink-0 items-center justify-center rounded-controle text-texto-secundario hover:bg-fundo-hover">
          <X aria-hidden strokeWidth={1.75} className="size-5" />
        </button>
      )}
    </div>
  );
}
