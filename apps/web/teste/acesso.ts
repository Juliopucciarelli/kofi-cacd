import { obterPrisma } from '@kofi/db';

const DIA_MS = 24 * 60 * 60 * 1000;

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
