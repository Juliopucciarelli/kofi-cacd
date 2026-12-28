'use client';

import { CampoNumeroFormatado } from '../primitivos/campo-numero-formatado.js';

/** Percentual com até 2 casas (`7,25 %`); o formulário guarda pontos-base inteiros (725), ou `null` vazio. */
export function CampoPercentual({ nome, rotulo }: { nome: string; rotulo: string }) {
  return <CampoNumeroFormatado nome={nome} rotulo={rotulo} sufixo=" %" />;
}
