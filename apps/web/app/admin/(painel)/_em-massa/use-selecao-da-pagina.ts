'use client';

import { useState } from 'react';

/**
 * As linhas marcadas da página visível (Q6). Quando a chave muda (outra página, outro filtro), a seleção
 * volta vazia: marcar vale só para o que está na tela.
 */
export function useSelecaoDaPagina(chaveDaPagina: string): [ReadonlySet<string>, (selecionados: Set<string>) => void] {
  const [estado, setEstado] = useState<{ chave: string; ids: ReadonlySet<string> }>({ chave: chaveDaPagina, ids: new Set() });
  const selecionados = estado.chave === chaveDaPagina ? estado.ids : new Set<string>();
  return [selecionados, (ids) => setEstado({ chave: chaveDaPagina, ids })];
}
