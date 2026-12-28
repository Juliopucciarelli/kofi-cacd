'use client';

import type { PrecosRes } from '@kofi/contracts';
import { CabecalhoPagina } from '@kofi/ui';
import { SeletorConcurso } from '../_importacao/seletor-concurso';
import { FormularioPrecos } from './formulario-precos';

type PropsTela = { concursos: { valor: string; rotulo: string }[]; precos: PrecosRes | null };

/** O título, o concurso no topo e o formulário dos preços dele, remontado a cada concurso (PLANOS-01). */
export function TelaPlanos({ concursos, precos }: PropsTela) {
  const concursoId = precos?.concurso.id ?? '';
  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Planos e Vouchers" />
      <div className="max-w-sm">
        <SeletorConcurso key={concursoId} concursos={concursos} concursoId={concursoId} rotaPagina="/admin/planos" />
      </div>
      {precos && <FormularioPrecos key={concursoId} precos={precos} />}
    </div>
  );
}
