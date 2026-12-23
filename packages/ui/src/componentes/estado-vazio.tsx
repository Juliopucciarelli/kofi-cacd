import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { Botao, classesBotao } from './botao.js';

type AcaoEstadoVazio = { rotulo: string; href: string } | { rotulo: string; aoClicar: () => void };

/** Área sem conteúdo: ícone, título, uma frase e uma ação que resolve (front-feedback.md §6). */
export function EstadoVazio({ icone: Icone, titulo, frase, acao }: { icone: LucideIcon; titulo: string; frase: string; acao: AcaoEstadoVazio }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-cartao border border-borda p-8 text-center">
      <Icone aria-hidden strokeWidth={1.75} className="size-6 text-texto-apagado" />
      <p className="text-cartao font-semibold text-texto">{titulo}</p>
      <p className="text-corpo text-texto-secundario">{frase}</p>
      {'href' in acao ? (
        <Link href={acao.href} className={classesBotao({ variante: 'primario' })}>
          {acao.rotulo}
        </Link>
      ) : (
        <Botao variante="primario" onClick={acao.aoClicar}>
          {acao.rotulo}
        </Botao>
      )}
    </div>
  );
}
