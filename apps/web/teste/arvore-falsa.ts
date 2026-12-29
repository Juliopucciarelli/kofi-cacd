import type { NoDoRaioX } from '@kofi/contracts';

/** Um uuid válido de teste, o número no fim. */
export const idFalso = (n: number) => `01900000-0000-7000-8000-${String(n).padStart(12, '0')}`;

const no = (n: number, pai: number | null, codigo: string, nivel: NoDoRaioX['nivel']): NoDoRaioX => ({
  id: idFalso(n),
  paiId: pai === null ? null : idFalso(pai),
  codigo,
  nome: `Nome ${codigo}`,
  nivel,
  questoes: 0,
  apostilas: 0,
});

/** Um Raio X para o modal "Mover": duas frentes com um item cada; DI.1 com dois subtópicos e HB.1 com um (ids 1 a 7). */
export const ARVORE_FALSA: NoDoRaioX[] = [
  no(1, null, 'DI', 1),
  no(2, 1, 'DI.1', 2),
  no(3, 2, 'DI-1.A', 3),
  no(4, 2, 'DI-1.B', 3),
  no(5, null, 'HB', 1),
  no(6, 5, 'HB.1', 2),
  no(7, 6, 'HB-1.C', 3),
];
