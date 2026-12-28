import { CODIGOS_PASSAPORTE, type CodigoPassaporte, type PrecosRes } from '@kofi/contracts';
import { obterPrisma } from '../cliente.js';

/** O nome de cada Passaporte na tela de preços (PLANOS-01). */
const NOMES_PASSAPORTE: Readonly<Record<CodigoPassaporte, string>> = {
  PASSAPORTE_INICIANTE: 'Passaporte Iniciante Anual',
  PASSAPORTE_AVANCADO: 'Passaporte Avançado Anual',
};

/**
 * Os preços de um concurso para o Admin: o desconto do Pix dele e os 2 Passaportes em ordem, cada um com o
 * preço cheio gravado ou `null` quando o concurso ainda não o tem (PLANOS-01, PLANOS-11). `null` quando o
 * concurso não existe.
 */
export async function lerPrecos(concursoId: string): Promise<PrecosRes | null> {
  const prisma = obterPrisma();
  const concurso = await prisma.concursos.findUnique({ where: { id: concursoId }, select: { id: true, nome: true, desconto_pix_pontos_base: true } });
  if (!concurso) return null;
  const linhas = await prisma.planos_precos.findMany({
    where: { concurso_id: concursoId, produto_codigo: { in: [...CODIGOS_PASSAPORTE] } },
    select: { produto_codigo: true, preco_vista_centavos: true },
  });
  const precoDe = new Map(linhas.map((linha) => [linha.produto_codigo, linha.preco_vista_centavos]));
  return {
    concurso: { id: concurso.id, nome: concurso.nome },
    planos: CODIGOS_PASSAPORTE.map((codigo) => ({ codigo, nome: NOMES_PASSAPORTE[codigo], precoCentavos: precoDe.get(codigo) ?? null })),
    descontoPixPontosBase: concurso.desconto_pix_pontos_base,
  };
}
