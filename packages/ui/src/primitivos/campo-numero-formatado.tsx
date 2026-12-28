'use client';

import { Controller, useFormContext } from 'react-hook-form';
import { NumericFormat } from 'react-number-format';
import { CLASSES_CONTROLE, MolduraCampo } from './moldura-campo.js';

type PropsCampoNumeroFormatado = {
  nome: string;
  rotulo: string;
  prefixo?: string;
  sufixo?: string;
  /** Sempre 2 casas no texto (moeda), em vez de até 2 (percentual). */
  casasFixas?: boolean;
};

/**
 * Número com milhar `.` e decimal `,`, até 2 casas (front-formularios-e-buscas.md §1, "Campos com máscara").
 * O formulário guarda o valor × 100 como inteiro (centavos, pontos-base), ou `null` com o campo vazio.
 */
export function CampoNumeroFormatado({ nome, rotulo, prefixo, sufixo, casasFixas = false }: PropsCampoNumeroFormatado) {
  const { control } = useFormContext();
  return (
    <MolduraCampo nome={nome} rotulo={rotulo}>
      {(atributos) => (
        <Controller
          name={nome}
          control={control}
          render={({ field }) => (
            <NumericFormat
              {...atributos}
              name={field.name}
              getInputRef={field.ref}
              onBlur={field.onBlur}
              value={typeof field.value === 'number' ? field.value / 100 : ''}
              onValueChange={({ floatValue }) => field.onChange(floatValue === undefined ? null : Math.round(floatValue * 100))}
              thousandSeparator="."
              decimalSeparator=","
              decimalScale={2}
              fixedDecimalScale={casasFixas}
              allowNegative={false}
              prefix={prefixo}
              suffix={sufixo}
              inputMode="decimal"
              className={CLASSES_CONTROLE}
            />
          )}
        />
      )}
    </MolduraCampo>
  );
}
