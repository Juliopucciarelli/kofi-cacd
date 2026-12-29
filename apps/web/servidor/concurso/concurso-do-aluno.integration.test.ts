import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, describe, expect, it } from 'vitest';
import { criarAluno, idDoCacd } from '../../teste/acesso';
import { garantirConcursoEscolhido, listarConcursosParaEscolha } from './concurso-do-aluno';

const concursoDe = async (usuarioId: string) =>
  (await obterPrisma().usuarios.findUniqueOrThrow({ where: { id: usuarioId }, select: { concurso_escolhido_id: true } })).concurso_escolhido_id;

const criarConcurso = async (sigla: string, nome: string, status: 'ativo' | 'rascunho' | 'inativo') =>
  (await obterPrisma().concursos.create({ data: { sigla, nome, status }, select: { id: true } })).id;

beforeAll(async () => {
  await semear(obterPrisma());
});

// A ordem importa: os primeiros casos rodam com o CACD como único concurso ativo (o TJSP do seed está em rascunho).
describe('concurso escolhido do aluno', () => {
  it('CHECKOUT-01 sem escolha e com um só concurso ativo, grava esse concurso e segue', async () => {
    const aluno = await criarAluno('checkout01@kofi.test');
    const cacd = await idDoCacd();

    expect(await garantirConcursoEscolhido(aluno)).toEqual({ tipo: 'escolhido', concursoId: cacd });
    expect(await concursoDe(aluno)).toBe(cacd);
  });

  it('CHECKOUT-02 com mais de um concurso ativo, o aluno sem escolha precisa escolher, entre os ativos em ordem de nome', async () => {
    const jaEscolheu = await criarAluno('checkout02-antes@kofi.test');
    await garantirConcursoEscolhido(jaEscolheu);
    const outro = await criarConcurso('OAB02', 'Advocacia — OAB', 'ativo');
    await criarConcurso('INATIVO02', 'A — Concurso inativo', 'inativo');
    const aluno = await criarAluno('checkout02@kofi.test');

    expect(await garantirConcursoEscolhido(aluno)).toEqual({ tipo: 'escolher' });
    expect(await concursoDe(aluno)).toBeNull();
    expect(await listarConcursosParaEscolha()).toEqual([
      { id: outro, nome: 'Advocacia — OAB' },
      { id: await idDoCacd(), nome: 'CACD — Concurso de Admissão à Carreira de Diplomata (IRBr)' },
    ]);
  });

  it('CHECKOUT-04 quem já escolheu mantém o mesmo concurso, mesmo com outro concurso ativo', async () => {
    const aluno = await criarAluno('checkout04@kofi.test');
    const outro = await criarConcurso('OAB04', 'Outro ativo', 'ativo');
    await obterPrisma().usuarios.update({ where: { id: aluno }, data: { concurso_escolhido_id: outro } });

    expect(await garantirConcursoEscolhido(aluno)).toEqual({ tipo: 'escolhido', concursoId: outro });
    expect(await garantirConcursoEscolhido(aluno)).toEqual({ tipo: 'escolhido', concursoId: outro });
    expect(await concursoDe(aluno)).toBe(outro);
  });
});
