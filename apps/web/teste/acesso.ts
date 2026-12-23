import { ErroDominio } from '@kofi/core';
import { obterPrisma } from '@kofi/db';
import { garantirAcesso, type PedidoAcesso } from '../servidor/acesso/garantir-acesso';

const DIA_MS = 24 * 60 * 60 * 1000;

/** 'liberado' ou o motivo da recusa de garantirAcesso. */
export async function resultadoDoAcesso(pedido: PedidoAcesso): Promise<string> {
  try {
    await garantirAcesso(pedido);
    return 'liberado';
  } catch (erro) {
    if (!(erro instanceof ErroDominio)) throw erro;
    return String(erro.detalhes?.motivo);
  }
}

/** As linhas de consumo_free do aluno. */
export function consumoDe(usuarioId: string) {
  return obterPrisma().consumo_free.findMany({ where: { usuario_id: usuarioId } });
}

/** Id do concurso CACD que o seed cria. */
export async function idDoCacd(): Promise<string> {
  const concurso = await obterPrisma().concursos.findUniqueOrThrow({ where: { sigla: 'CACD' }, select: { id: true } });
  return concurso.id;
}

/** Aluno sem senha, só para as regras de acesso. */
export async function criarAluno(email: string): Promise<string> {
  const usuario = await obterPrisma().usuarios.create({ data: { email, nome: 'Aluno de Teste', papel: 'aluno' } });
  return usuario.id;
}

/** Simulado publicado do concurso. */
export async function criarSimulado(concursoId: string, nivel: 'iniciante' | 'avancado', simuladoFree = false): Promise<{ id: string; concurso_id: string; nivel: 'iniciante' | 'avancado'; simulado_free: boolean }> {
  const codigo = `SIM-${nivel}-${Math.random().toString(36).slice(2, 10)}`;
  return obterPrisma().simulados.create({
    data: { concurso_id: concursoId, codigo, titulo: codigo, edicao_numero: 2, nivel, simulado_free: simuladoFree, status: 'publicado' },
    select: { id: true, concurso_id: true, nivel: true, simulado_free: true },
  });
}

/** Compra unitária de simulado; `statusPagamento` nulo é a compra sem pagamento (cortesia). */
export async function comprarSimulado(
  usuarioId: string,
  simulado: { id: string; concurso_id: string },
  statusPagamento: 'pendente' | 'confirmado' | 'recusado' | 'estornado' | 'chargeback' | null,
): Promise<void> {
  const prisma = obterPrisma();
  const pagamento = statusPagamento
    ? await prisma.pagamentos.create({
        data: {
          usuario_id: usuarioId,
          concurso_id: simulado.concurso_id,
          meio_pagamento: 'pix',
          valor_bruto_centavos: 2500,
          valor_liquido_centavos: 2500,
          status: statusPagamento,
        },
        select: { id: true },
      })
    : null;
  await prisma.simulados_avulsos_comprados.create({ data: { usuario_id: usuarioId, simulado_id: simulado.id, pagamento_id: pagamento?.id ?? null } });
}

interface Licenca {
  usuarioId: string;
  concursoId: string;
  produto: string;
  status?: 'pendente' | 'ativa' | 'cancelada_arrependimento' | 'cancelada_admin' | 'expirada';
  inicioEm?: Date;
  fimEm?: Date;
  escopoExtra?: string | null;
  cortesia?: boolean;
}

/** Grava uma linha em assinaturas, por padrão ativa de ontem a daqui a 300 dias. */
export async function darLicenca({ usuarioId, concursoId, produto, status = 'ativa', inicioEm, fimEm, escopoExtra = null, cortesia = false }: Licenca): Promise<void> {
  const prisma = obterPrisma();
  const preco = await prisma.planos_precos.findUniqueOrThrow({
    where: { concurso_id_produto_codigo: { concurso_id: concursoId, produto_codigo: produto } },
    select: { id: true },
  });
  const agora = Date.now();
  await prisma.assinaturas.create({
    data: {
      usuario_id: usuarioId,
      concurso_id: concursoId,
      plano_preco_id: preco.id,
      produto_codigo: produto,
      escopo_extra: escopoExtra,
      status,
      cortesia,
      inicio_em: inicioEm ?? new Date(agora - DIA_MS),
      fim_em: fimEm ?? new Date(agora + 300 * DIA_MS),
    },
  });
}
