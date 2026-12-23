import { ErroDominio, gerarId } from '@kofi/core';
import { obterPrisma, semear } from '@kofi/db';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { criarAluno, darLicenca, idDoCacd } from '../../teste/acesso';
import { entrarComo, usarAmbienteWebDeTeste } from '../../teste/sessao';
import { rotaAluno } from '../rotas/rota';
import { garantirAcesso } from './garantir-acesso';
import { recursoDaApostila } from './recursos';

let cacd: string;
let sequencia = 0;
const novoEmail = () => `acesso${(sequencia += 1)}@kofi.test`;
const apostila = () => recursoDaApostila({ id: gerarId(), concurso_id: cacd });

async function abrirApostilas(usuarioId: string, quantas: number): Promise<void> {
  for (let i = 0; i < quantas; i += 1) await garantirAcesso({ usuarioId, recurso: apostila() });
}

/** O erro que garantirAcesso lançou, ou falha o teste. */
async function recusaDe(promessa: Promise<void>): Promise<ErroDominio> {
  const erro = await promessa.then(
    () => null,
    (e: unknown) => e,
  );
  expect(erro).toBeInstanceOf(ErroDominio);
  return erro as ErroDominio;
}

const consumoDe = (usuarioId: string) => obterPrisma().consumo_free.findMany({ where: { usuario_id: usuarioId } });

beforeAll(async () => {
  await semear(obterPrisma());
  cacd = await idDoCacd();
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('garantirAcesso', () => {
  it.each(['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO'])('ACESSO-03 com %s ativo libera apostilas sem gravar consumo_free', async (produto) => {
    const usuarioId = await criarAluno(novoEmail());
    await darLicenca({ usuarioId, concursoId: cacd, produto });
    await abrirApostilas(usuarioId, 9);
    expect(await consumoDe(usuarioId)).toHaveLength(0);
  });

  it('ACESSO-18 a licença de cortesia libera como a paga, sem gravar consumo_free', async () => {
    const usuarioId = await criarAluno(novoEmail());
    await darLicenca({ usuarioId, concursoId: cacd, produto: 'AVULSO_APOSTILAS', cortesia: true });
    await abrirApostilas(usuarioId, 9);
    expect(await consumoDe(usuarioId)).toHaveLength(0);
  });

  it('ACESSO-19 o aluno Free abre 8 apostilas e cada uma vira uma linha de consumo_free com usuário, concurso, recurso e id', async () => {
    const usuarioId = await criarAluno(novoEmail());
    const abertas = Array.from({ length: 8 }, apostila);
    for (const recurso of abertas) await garantirAcesso({ usuarioId, recurso });
    const linhas = await consumoDe(usuarioId);
    expect(linhas.map((l) => ({ concurso: l.concurso_id, recurso: l.recurso, id: l.recurso_id })).sort((a, b) => a.id.localeCompare(b.id))).toEqual(
      abertas.map((r) => ({ concurso: cacd, recurso: 'apostila', id: (r as { id: string }).id })).sort((a, b) => a.id.localeCompare(b.id)),
    );
  });

  it('ACESSO-20 a 9ª apostila do Free é recusada com cota_free_esgotada e não grava nada', async () => {
    const usuarioId = await criarAluno(novoEmail());
    await abrirApostilas(usuarioId, 8);
    const erro = await recusaDe(garantirAcesso({ usuarioId, recurso: apostila() }));
    expect([erro.codigo, erro.detalhes]).toEqual(['sem_acesso', { motivo: 'cota_free_esgotada', ponto: 'apostila' }]);
    expect(await consumoDe(usuarioId)).toHaveLength(8);
  });

  it('ACESSO-39 a recusa grava acesso_recusado com usuário, concurso, ponto_bloqueio e o motivo', async () => {
    const usuarioId = await criarAluno(novoEmail());
    await abrirApostilas(usuarioId, 8);
    await recusaDe(garantirAcesso({ usuarioId, recurso: apostila() }));
    const eventos = await obterPrisma().eventos_produto.findMany({ where: { usuario_id: usuarioId } });
    expect(eventos).toHaveLength(1);
    expect(eventos[0]).toMatchObject({
      nome_evento: 'acesso_recusado',
      usuario_id: usuarioId,
      concurso_id: cacd,
      ponto_bloqueio: 'apostila',
      metadata_json: { motivo: 'cota_free_esgotada' },
    });
  });

  it('ACESSO-38 pela rota, a recusa responde 403 sem_acesso com a mensagem, o motivo e o ponto', async () => {
    const { cookie, usuarioId } = await entrarComo('aluno', novoEmail());
    await abrirApostilas(usuarioId, 8);
    const rota = rotaAluno({
      saida: z.object({ ok: z.boolean() }),
      executar: async ({ sessao }) => {
        await garantirAcesso({ usuarioId: sessao.usuarioId, recurso: apostila() });
        return { ok: true };
      },
    });
    const resposta = await rota(new Request('http://localhost:3000/api/v1/teste', { headers: { cookie } }), { params: Promise.resolve({}) });
    expect(resposta.status).toBe(403);
    expect(await resposta.json()).toEqual({
      erro: { codigo: 'sem_acesso', mensagem: 'Este conteúdo não está liberado no seu plano.', motivo: 'cota_free_esgotada', ponto: 'apostila' },
    });
  });

  it('ACESSO-38 da recusa só saem motivo e ponto: outra chave dos detalhes não chega à resposta', async () => {
    const { cookie } = await entrarComo('aluno', novoEmail());
    const rota = rotaAluno({
      saida: z.object({ ok: z.boolean() }),
      executar: async () => {
        throw new ErroDominio('sem_acesso', { motivo: 'plano', ponto: 'simulado', licencas: ['PASSAPORTE_INICIANTE'] });
      },
    });
    const resposta = await rota(new Request('http://localhost:3000/api/v1/teste', { headers: { cookie } }), { params: Promise.resolve({}) });
    expect(await resposta.json()).toEqual({
      erro: { codigo: 'sem_acesso', mensagem: 'Este conteúdo não está liberado no seu plano.', motivo: 'plano', ponto: 'simulado' },
    });
  });
});
