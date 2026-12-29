import { randomUUID } from 'node:crypto';
import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { postarELer } from '../../../../teste/raiox';
import { entrarComo, usarAmbienteWebDeTeste } from '../../../../teste/sessao';
import { POST as escolher } from './route';

const CAMINHO = '/api/v1/concurso';

const concursoDe = async (usuarioId: string) =>
  (await obterPrisma().usuarios.findUniqueOrThrow({ where: { id: usuarioId }, select: { concurso_escolhido_id: true } })).concurso_escolhido_id;

let ativo: string;
let segundo: string;
let rascunho: string;

beforeAll(async () => {
  await semear(obterPrisma());
  const criar = async (sigla: string, status: 'ativo' | 'rascunho') =>
    (await obterPrisma().concursos.create({ data: { sigla, nome: `Concurso ${sigla}`, status }, select: { id: true } })).id;
  ativo = await criar('ESC1', 'ativo');
  segundo = await criar('ESC2', 'ativo');
  rascunho = await criar('ESC3', 'rascunho');
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

describe('POST /api/v1/concurso', () => {
  it('CHECKOUT-03 grava o concurso escolhido do aluno', async () => {
    const { cookie, usuarioId } = await entrarComo('aluno', 'checkout03@kofi.test');

    expect(await postarELer(escolher, CAMINHO, { concursoId: ativo }, cookie)).toEqual({ status: 200, corpo: { concursoId: ativo } });
    expect(await concursoDe(usuarioId)).toBe(ativo);
  });

  it.each([
    ['que não existe', () => randomUUID()],
    ['em rascunho', () => rascunho],
  ])('CHECKOUT-06 concurso %s dá 400 entrada_invalida sem gravar nada', async (_caso, concurso) => {
    const { cookie, usuarioId } = await entrarComo('aluno', `checkout06-${randomUUID()}@kofi.test`);

    const resposta = await postarELer(escolher, CAMINHO, { concursoId: concurso() }, cookie);

    expect(resposta.status).toBe(400);
    expect(resposta.corpo.erro.codigo).toBe('entrada_invalida');
    expect(await concursoDe(usuarioId)).toBeNull();
  });

  it('CHECKOUT-06 quem já escolheu recebe 409 concurso_ja_escolhido e o concurso gravado fica o mesmo', async () => {
    const { cookie, usuarioId } = await entrarComo('aluno', 'checkout06-troca@kofi.test');
    await postarELer(escolher, CAMINHO, { concursoId: ativo }, cookie);

    const resposta = await postarELer(escolher, CAMINHO, { concursoId: segundo }, cookie);

    expect(resposta.status).toBe(409);
    expect(resposta.corpo.erro.codigo).toBe('concurso_ja_escolhido');
    expect(await concursoDe(usuarioId)).toBe(ativo);
  });

  it('CHECKOUT-26 sem sessão responde 401 e com sessão de Admin responde 403, sem gravar', async () => {
    const admin = await entrarComo('admin', 'checkout26-concurso@kofi.test');

    expect((await postarELer(escolher, CAMINHO, { concursoId: ativo }, null)).status).toBe(401);
    expect((await postarELer(escolher, CAMINHO, { concursoId: ativo }, admin.cookie)).status).toBe(403);
    expect(await concursoDe(admin.usuarioId)).toBeNull();
  });
});
