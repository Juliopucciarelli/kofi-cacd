'use client';

import { CampoNumeroFormatado } from '../primitivos/campo-numero-formatado.js';

/** Valor em reais (`R$ 1.078,80`); o formulário guarda centavos inteiros, ou `null` vazio. */
export function CampoMoeda({ nome, rotulo }: { nome: string; rotulo: string }) {
  return <CampoNumeroFormatado nome={nome} rotulo={rotulo} prefixo="R$ " casasFixas />;
}
