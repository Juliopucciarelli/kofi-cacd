import { calcularPrecoPix } from './preco-pix.js';

/** Os 2 Passaportes da Onda 1, na ordem do modal (AD-019). O core não importa `contracts`, como `pode-acessar.ts`. */
const PASSAPORTES = ['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO'] as const;

export type Passaporte = (typeof PASSAPORTES)[number];

export interface PlanoDoConcurso {
  codigo: string;
  precoCentavos: number | null;
  ativo: boolean;
}

interface PassaporteOfertado {
  codigo: Passaporte;
  precoCentavos: number;
  precoPixCentavos: number;
}

export interface Oferta {
  passaportes: PassaporteOfertado[];
  avisoUpgradeProporcional: boolean;
}

/** O maior Passaporte entre as licenças ativas do aluno: o Avançado vence o Iniciante; avulsos não contam. */
export function passaporteAtivo(produtos: readonly { codigo: string }[]): Passaporte | null {
  const codigos = produtos.map((produto) => produto.codigo);
  if (codigos.includes('PASSAPORTE_AVANCADO')) return 'PASSAPORTE_AVANCADO';
  return codigos.includes('PASSAPORTE_INICIANTE') ? 'PASSAPORTE_INICIANTE' : null;
}

/** O botão "Upgrade" aparece para quem não tem Passaporte ou tem o Iniciante (CHECKOUT-07, CHECKOUT-08). */
export function mostrarUpgrade(ativo: Passaporte | null): boolean {
  return ativo !== 'PASSAPORTE_AVANCADO';
}

/**
 * Os Passaportes que o aluno ainda não tem e estão à venda no concurso, com o preço do Pix já calculado
 * (CHECKOUT-10 a CHECKOUT-12, CHECKOUT-15, CHECKOUT-16). Com o Iniciante, só o Avançado, pelo preço cheio e
 * com o aviso do upgrade proporcional (CHECKOUT-11); com o Avançado, nada. Plano inativo, sem preço ou que
 * não é Passaporte nunca entra.
 */
export function montarOferta({ ativo, planos, descontoPontosBase }: { ativo: Passaporte | null; planos: readonly PlanoDoConcurso[]; descontoPontosBase: number }): Oferta {
  const faltam: readonly Passaporte[] = ativo === 'PASSAPORTE_AVANCADO' ? [] : ativo === 'PASSAPORTE_INICIANTE' ? ['PASSAPORTE_AVANCADO'] : PASSAPORTES;
  const passaportes = faltam.flatMap((codigo): PassaporteOfertado[] => {
    const plano = planos.find((p) => p.codigo === codigo);
    if (!plano?.ativo || plano.precoCentavos === null) return [];
    return [{ codigo, precoCentavos: plano.precoCentavos, precoPixCentavos: calcularPrecoPix(plano.precoCentavos, descontoPontosBase) }];
  });
  return { passaportes, avisoUpgradeProporcional: ativo === 'PASSAPORTE_INICIANTE' };
}
