import type { PrismaClient } from '../gerado/prisma/client.js';
import { BANCAS, CONCURSOS, EDITAL_CACD_2026, FERIADOS_2027, PARAMETROS, PRECOS_CACD } from './dados.js';

/**
 * Carrega os dados de referência só inserindo o que falta: todo insert é `createMany` com
 * `skipDuplicates` (ON CONFLICT DO NOTHING) sobre uma chave natural UNIQUE. Nenhum update nem
 * upsert, para nunca desfazer um preço ou parâmetro editado pelo Admin (BASE-22, BASE-23, N9).
 */
export async function semear(prisma: PrismaClient): Promise<void> {
  await prisma.concursos.createMany({ data: [...CONCURSOS], skipDuplicates: true });
  await prisma.bancas.createMany({ data: [...BANCAS], skipDuplicates: true });

  const idPorSigla = async (tabela: 'concursos' | 'bancas', sigla: string) => {
    const linha =
      tabela === 'concursos'
        ? await prisma.concursos.findUniqueOrThrow({ where: { sigla }, select: { id: true } })
        : await prisma.bancas.findUniqueOrThrow({ where: { sigla }, select: { id: true } });
    return linha.id;
  };
  const cacdId = await idPorSigla('concursos', 'CACD');

  const { concurso: _concurso, banca, ...edital } = EDITAL_CACD_2026;
  await prisma.editais.createMany({
    data: [{ ...edital, concurso_id: cacdId, banca_id: await idPorSigla('bancas', banca) }],
    skipDuplicates: true,
  });

  await prisma.planos_precos.createMany({
    data: PRECOS_CACD.map((preco) => ({ ...preco, concurso_id: cacdId, duracao_dias: 365, ativo: true })),
    skipDuplicates: true,
  });

  await prisma.configuracoes.createMany({
    data: PARAMETROS.map(({ chave, concurso, valor, descricao }) => ({
      chave,
      concurso_id: concurso === 'CACD' ? cacdId : null,
      valor_json: valor as object,
      descricao,
    })),
    skipDuplicates: true,
  });

  await prisma.feriados.createMany({
    data: FERIADOS_2027.map(({ data, nome }) => ({ data_feriado: new Date(`${data}T00:00:00Z`), nome, nacional: true })),
    skipDuplicates: true,
  });
}
