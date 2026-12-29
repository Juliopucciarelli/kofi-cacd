import { CAMPO_DO_PASSAPORTE, CODIGOS_PASSAPORTE, type CodigoPassaporte, type PrecosRes, type SalvarPrecosReq } from '@kofi/contracts';
import { ErroDominio } from '@kofi/core';
import { obterPrisma } from '../cliente.js';
import { registrarAuditoria } from './auditoria.js';

/** O nome de cada Passaporte na tela de preços (PLANOS-01). */
const NOMES_PASSAPORTE: Readonly<Record<CodigoPassaporte, string>> = {
  PASSAPORTE_INICIANTE: 'Passaporte Iniciante Anual',
  PASSAPORTE_AVANCADO: 'Passaporte Avançado Anual',
};

/** O concurso e as linhas dos 2 Passaportes dele; só os códigos de `CODIGOS_PASSAPORTE` são lidos. `null` sem concurso. */
async function lerPassaportesDoConcurso(concursoId: string) {
  const prisma = obterPrisma();
  const concurso = await prisma.concursos.findUnique({ where: { id: concursoId }, select: { id: true, nome: true, desconto_pix_pontos_base: true } });
  if (!concurso) return null;
  const linhas = await prisma.planos_precos.findMany({
    where: { concurso_id: concursoId, produto_codigo: { in: [...CODIGOS_PASSAPORTE] } },
    select: { produto_codigo: true, preco_vista_centavos: true, ativo: true },
  });
  return { concurso, linhas };
}

/**
 * Os Passaportes do concurso para o modal do aluno: código, preço cheio e se está ativo, e o desconto do Pix.
 * Lido a cada abertura, sem cache (CHECKOUT-14); nenhum produto além dos 2 Passaportes (CHECKOUT-16).
 */
export async function lerPassaportesAVenda(
  concursoId: string,
): Promise<{ descontoPixPontosBase: number; planos: { codigo: string; precoCentavos: number; ativo: boolean }[] } | null> {
  const lidos = await lerPassaportesDoConcurso(concursoId);
  if (!lidos) return null;
  return {
    descontoPixPontosBase: lidos.concurso.desconto_pix_pontos_base,
    planos: lidos.linhas.map((linha) => ({ codigo: linha.produto_codigo, precoCentavos: linha.preco_vista_centavos, ativo: linha.ativo })),
  };
}

/**
 * Os preços de um concurso para o Admin: o desconto do Pix dele e os 2 Passaportes em ordem, cada um com o
 * preço cheio gravado ou `null` quando o concurso ainda não o tem (PLANOS-01, PLANOS-11). `null` quando o
 * concurso não existe.
 */
export async function lerPrecos(concursoId: string): Promise<PrecosRes | null> {
  const lidos = await lerPassaportesDoConcurso(concursoId);
  if (!lidos) return null;
  const { concurso, linhas } = lidos;
  const precoDe = new Map(linhas.map((linha) => [linha.produto_codigo, linha.preco_vista_centavos]));
  return {
    concurso: { id: concurso.id, nome: concurso.nome },
    planos: CODIGOS_PASSAPORTE.map((codigo) => ({ codigo, nome: NOMES_PASSAPORTE[codigo], precoCentavos: precoDe.get(codigo) ?? null })),
    descontoPixPontosBase: concurso.desconto_pix_pontos_base,
  };
}

type Ator = { id: string; ip: string | null };

type LinhaPreco = { id: string; produto_codigo: string; preco_vista_centavos: number };

/**
 * Grava os preços cheios e o desconto do Pix enviados, com a linha do concurso travada (`FOR UPDATE`) até o
 * fim: dois salvamentos do mesmo concurso entram em fila, e o último vence (PLANOS-12); a trava também impede
 * que o mesmo Passaporte seja criado duas vezes (PLANOS-17). Cada valor mudado grava a auditoria na mesma
 * transação, com o valor anterior e o novo: `planos.preco_alterado` ou `concursos.desconto_pix_alterado`
 * (PLANOS-04, PLANOS-05, PLANOS-08). Preço esvaziado num plano que existe dá `entrada_invalida` antes de
 * qualquer escrita (PLANOS-06). Concurso que não existe dá `nao_encontrado`.
 */
export async function salvarPrecos(pedido: SalvarPrecosReq, ator: Ator): Promise<void> {
  await obterPrisma().$transaction(async (tx) => {
    const [concurso] = await tx.$queryRaw<{ sigla: string; desconto_pix_pontos_base: number }[]>`
      SELECT sigla, desconto_pix_pontos_base FROM concursos WHERE id = ${pedido.concursoId}::uuid FOR UPDATE`;
    if (!concurso) throw new ErroDominio('nao_encontrado');
    const linhas: LinhaPreco[] = await tx.planos_precos.findMany({
      where: { concurso_id: pedido.concursoId, produto_codigo: { in: [...CODIGOS_PASSAPORTE] } },
      select: { id: true, produto_codigo: true, preco_vista_centavos: true },
    });
    const mudancas = CODIGOS_PASSAPORTE.flatMap((codigo) => {
      const novo = pedido[CAMPO_DO_PASSAPORTE[codigo]];
      const linha = linhas.find((l) => l.produto_codigo === codigo);
      if (novo === null && linha) throw new ErroDominio('entrada_invalida');
      // Chave ausente (campo que o Admin não alterou), vazio de plano que não existe e valor igual ao gravado
      // não escrevem nada (PLANOS-09, PLANOS-11, PLANOS-19).
      return typeof novo === 'number' && novo !== linha?.preco_vista_centavos ? [{ codigo, linha, novo }] : [];
    });
    const retrato = (codigo: CodigoPassaporte, preco: number) => ({ codigo, concurso: concurso.sigla, preco_vista_centavos: preco });
    for (const { codigo, linha, novo } of mudancas) {
      // Plano que o concurso não tem nasce com o preço salvo: Passaporte anual, 365 dias, ativo (PLANOS-17).
      const { id } = linha
        ? await tx.planos_precos.update({ where: { id: linha.id }, data: { preco_vista_centavos: novo, updated_at: new Date() }, select: { id: true } })
        : await tx.planos_precos.create({
            data: {
              concurso_id: pedido.concursoId,
              produto_codigo: codigo,
              tipo_produto: 'passaporte',
              nome_exibicao: `${NOMES_PASSAPORTE[codigo]} (365 dias)`,
              preco_vista_centavos: novo,
              duracao_dias: 365,
              ativo: true,
            },
            select: { id: true },
          });
      await registrarAuditoria(tx, {
        atorId: ator.id,
        acao: 'planos.preco_alterado',
        entidade: 'planos_precos',
        entidadeId: id,
        antes: linha ? retrato(codigo, linha.preco_vista_centavos) : null,
        depois: retrato(codigo, novo),
        ip: ator.ip,
      });
    }
    const desconto = pedido.descontoPixPontosBase;
    if (desconto === undefined || desconto === concurso.desconto_pix_pontos_base) return;
    // O desconto vale para os 2 Passaportes do concurso e só dele (PLANOS-05).
    await tx.concursos.update({ where: { id: pedido.concursoId }, data: { desconto_pix_pontos_base: desconto } });
    await registrarAuditoria(tx, {
      atorId: ator.id,
      acao: 'concursos.desconto_pix_alterado',
      entidade: 'concursos',
      entidadeId: pedido.concursoId,
      antes: { codigo: concurso.sigla, desconto_pix_pontos_base: concurso.desconto_pix_pontos_base },
      depois: { codigo: concurso.sigla, desconto_pix_pontos_base: desconto },
      ip: ator.ip,
    });
  });
}
