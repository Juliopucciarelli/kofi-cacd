/**
 * O jsdom não aplica media queries. Estas regras fazem as classes responsivas da casca valerem como
 * numa tela larga (a partir de 768px) ou estreita (abaixo de 768px): o que elas escondem sai da árvore
 * acessível e da ordem do Tab. A tela de verdade é conferida na visita C1.
 */
export function simularLargura(largura: 'desktop' | 'celular'): void {
  desfazerLargura();
  const estilo = document.createElement('style');
  estilo.dataset.larguraSimulada = largura;
  estilo.textContent = largura === 'desktop' ? '.md\\:hidden { display: none; }' : '.max-md\\:hidden { display: none; }';
  document.head.append(estilo);
}

export function desfazerLargura(): void {
  for (const estilo of document.querySelectorAll('style[data-largura-simulada]')) estilo.remove();
}
