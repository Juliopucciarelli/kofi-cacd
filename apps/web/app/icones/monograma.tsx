import { COR_FUNDO, COR_TEMA } from '@kofi/ui';

/**
 * Monograma "K" provisório do ícone do PWA (Q5), em traços SVG para não depender de arquivo de fonte.
 * O ícone `maskable` encolhe o "K" para caber na zona segura de 80% que o sistema pode recortar.
 */
export function Monograma({ tamanho, mascaravel }: { tamanho: number; mascaravel: boolean }) {
  const lado = Math.round(tamanho * (mascaravel ? 0.6 : 0.8));
  return (
    <div style={{ width: tamanho, height: tamanho, display: 'flex', alignItems: 'center', justifyContent: 'center', background: COR_TEMA }}>
      <svg width={lado} height={lado} viewBox="0 0 100 100" fill="none" stroke={COR_FUNDO} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round">
        <path d="M32 18 V82" />
        <path d="M70 18 L34 54" />
        <path d="M46 44 L72 82" />
      </svg>
    </div>
  );
}
