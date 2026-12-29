import { ProvedorFeedback } from '@kofi/ui';
import { render } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import type { ReactNode } from 'react';

/** Mostra a tela de uma página do Admin com a URL dada e os avisos da página. */
export function abrirComUrl(tela: ReactNode, busca = '?concurso=c1'): void {
  render(
    <NuqsTestingAdapter searchParams={busca}>
      <ProvedorFeedback />
      {tela}
    </NuqsTestingAdapter>,
  );
}
