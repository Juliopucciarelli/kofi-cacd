import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { comprarSimulado, criarAluno, criarSimulado, darLicenca, idDoCacd, resultadoDoAcesso as resultado } from '../../teste/acesso';
import type { PedidoAcesso } from './garantir-acesso';
import { recursoDoSimulado, recursoDosErrosDoSimulado } from './recursos';

const DIA_MS = 24 * 60 * 60 * 1000;
let cacd: string;
let sequencia = 0;
const novoEmail = () => `licenca${(sequencia += 1)}@kofi.test`;

async function simuladoIniciante(): Promise<PedidoAcesso['recurso']> {
  return recursoDoSimulado(await criarSimulado(cacd, 'iniciante'));
}

beforeAll(async () => {
  await semear(obterPrisma());
  cacd = await idDoCacd();
});

describe('licenças que valem', () => {
  it.each(['pendente', 'cancelada_arrependimento', 'cancelada_admin', 'expirada'] as const)(
    'ACESSO-17 Passaporte com status %s não libera o simulado iniciante',
    async (status) => {
      const usuarioId = await criarAluno(novoEmail());
      await darLicenca({ usuarioId, concursoId: cacd, produto: 'PASSAPORTE_INICIANTE', status });
      expect(await resultado({ usuarioId, recurso: await simuladoIniciante() })).toBe('plano');
    },
  );

  it('ACESSO-17 Passaporte que começa depois do pedido não libera', async () => {
    const usuarioId = await criarAluno(novoEmail());
    await darLicenca({ usuarioId, concursoId: cacd, produto: 'PASSAPORTE_INICIANTE', inicioEm: new Date(Date.now() + DIA_MS) });
    expect(await resultado({ usuarioId, recurso: await simuladoIniciante() })).toBe('plano');
  });

  it('ACESSO-17 Passaporte com fim_em igual ao momento do pedido, ou antes dele, não libera', async () => {
    const usuarioId = await criarAluno(novoEmail());
    const fimEm = new Date(Date.now() - DIA_MS);
    await darLicenca({ usuarioId, concursoId: cacd, produto: 'PASSAPORTE_INICIANTE', inicioEm: new Date(fimEm.getTime() - 300 * DIA_MS), fimEm });
    const recurso = await simuladoIniciante();
    expect(await resultado({ usuarioId, recurso, agora: fimEm })).toBe('plano');
    expect(await resultado({ usuarioId, recurso })).toBe('plano');
    expect(await resultado({ usuarioId, recurso, agora: new Date(fimEm.getTime() - 1000) })).toBe('liberado');
  });

  it('ACESSO-17 Passaporte de outro concurso não libera o simulado do CACD', async () => {
    const prisma = obterPrisma();
    const outro = await prisma.concursos.create({ data: { sigla: 'TJSP', nome: 'Outro concurso' } });
    await prisma.planos_precos.create({
      data: { concurso_id: outro.id, produto_codigo: 'PASSAPORTE_INICIANTE', tipo_produto: 'passaporte', nome_exibicao: 'Passaporte', preco_vista_centavos: 100000 },
    });
    const usuarioId = await criarAluno(novoEmail());
    await darLicenca({ usuarioId, concursoId: outro.id, produto: 'PASSAPORTE_INICIANTE' });
    expect(await resultado({ usuarioId, recurso: await simuladoIniciante() })).toBe('plano');
  });

  it('ACESSO-15 a compra unitária confirmada libera só aquele simulado', async () => {
    const usuarioId = await criarAluno(novoEmail());
    const comprado = await criarSimulado(cacd, 'avancado');
    const outro = await criarSimulado(cacd, 'avancado');
    await comprarSimulado(usuarioId, comprado, 'confirmado');
    expect(await resultado({ usuarioId, recurso: recursoDoSimulado(comprado) })).toBe('liberado');
    expect(await resultado({ usuarioId, recurso: recursoDoSimulado(outro) })).toBe('plano');
  });

  it.each(['pendente', 'recusado', 'estornado', 'chargeback'] as const)('ACESSO-41 a compra unitária com pagamento %s não libera o simulado', async (status) => {
    const usuarioId = await criarAluno(novoEmail());
    const simulado = await criarSimulado(cacd, 'avancado');
    await comprarSimulado(usuarioId, simulado, status);
    expect(await resultado({ usuarioId, recurso: recursoDoSimulado(simulado) })).toBe('plano');
  });

  it('ACESSO-41 a compra unitária sem pagamento (cortesia) libera o simulado', async () => {
    const usuarioId = await criarAluno(novoEmail());
    const simulado = await criarSimulado(cacd, 'avancado');
    await comprarSimulado(usuarioId, simulado, null);
    expect(await resultado({ usuarioId, recurso: recursoDoSimulado(simulado) })).toBe('liberado');
  });

  it('ACESSO-35 os erros do simulado no Caderno de Erros abrem com a compra confirmada dele ou o pacote do nível, e não com a compra pendente', async () => {
    const [confirmado, pendente, doPacote] = [await criarAluno(novoEmail()), await criarAluno(novoEmail()), await criarAluno(novoEmail())];
    const simulado = await criarSimulado(cacd, 'avancado');
    await comprarSimulado(confirmado, simulado, 'confirmado');
    await comprarSimulado(pendente, simulado, 'pendente');
    await darLicenca({ usuarioId: doPacote, concursoId: cacd, produto: 'AVULSO_SIM_ADV_CICLO' });
    const recurso = recursoDosErrosDoSimulado(simulado);
    expect(await resultado({ usuarioId: confirmado, recurso })).toBe('liberado');
    expect(await resultado({ usuarioId: doPacote, recurso })).toBe('liberado');
    expect(await resultado({ usuarioId: pendente, recurso })).toBe('plano');
  });
});
