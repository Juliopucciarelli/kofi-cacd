'use client';

import type { PrecosRes } from '@kofi/contracts';
import { CampoMoeda, CampoPercentual, Formulario } from '@kofi/ui';
import { useForm } from 'react-hook-form';

/** O campo do formulário de cada Passaporte. */
const CAMPO_DO_PLANO = { PASSAPORTE_INICIANTE: 'precoIniciante', PASSAPORTE_AVANCADO: 'precoAvancado' } as const;

type ValoresPrecos = { precoIniciante: number | null; precoAvancado: number | null; descontoPixPontosBase: number };

/** O preço cheio de cada Passaporte e o desconto do Pix do concurso, como estão gravados (PLANOS-01). */
export function FormularioPrecos({ precos }: { precos: PrecosRes }) {
  const valorDe = (codigo: keyof typeof CAMPO_DO_PLANO) => precos.planos.find((plano) => plano.codigo === codigo)?.precoCentavos ?? null;
  const form = useForm<ValoresPrecos>({
    defaultValues: {
      precoIniciante: valorDe('PASSAPORTE_INICIANTE'),
      precoAvancado: valorDe('PASSAPORTE_AVANCADO'),
      descontoPixPontosBase: precos.descontoPixPontosBase,
    },
  });
  return (
    <Formulario form={form} aoEnviar={() => undefined} className="flex max-w-xl flex-col gap-6">
      {precos.planos.map((plano) => (
        <section key={plano.codigo} aria-label={plano.nome} className="flex flex-col gap-2">
          <h2 className="text-cartao font-semibold text-texto">{plano.nome}</h2>
          <CampoMoeda nome={CAMPO_DO_PLANO[plano.codigo]} rotulo="Preço cheio" />
        </section>
      ))}
      <CampoPercentual nome="descontoPixPontosBase" rotulo="Desconto do Pix (%)" />
    </Formulario>
  );
}
