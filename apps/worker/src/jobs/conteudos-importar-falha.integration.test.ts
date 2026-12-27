import { criarImportacao, obterPrisma } from '@kofi/db';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { criarConcursoEAdmin } from '../../teste/importacao.ts';
import { importarApostilas, JOB_IMPORTAR_APOSTILAS } from './conteudos-importar.ts';

// Depois do 1º pacote de 50 já gravado na transação, o aviso de avanço lança: a gravação cai no meio.
const falha = vi.hoisted(() => ({ ativa: true }));
vi.mock('@kofi/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('@kofi/db')>();
  return {
    ...real,
    registrarAvancoImportacao: async (importacaoId: string, feitos: number) => {
      if (falha.ativa && feitos === 1) throw new Error('banco caiu depois do primeiro pacote');
      await real.registrarAvancoImportacao(importacaoId, feitos);
    },
  };
});

let concursoId = '';
let adminId = '';
const codigos = Array.from({ length: 30 }, (_, i) => `F${i + 1}`);

beforeAll(async () => {
  ({ concursoId, adminId } = await criarConcursoEAdmin('CFALHA'));
  const prisma = obterPrisma();
  let paiId: string | null = null;
  for (const nivel of [1, 2] as const) {
    ({ id: paiId } = await prisma.assuntos.create({ data: { concurso_id: concursoId, codigo: `N${nivel}`, nivel_arvore: nivel, nome: `Nível ${nivel}`, pai_id: paiId }, select: { id: true } }));
  }
  await prisma.assuntos.createMany({ data: codigos.map((codigo) => ({ concurso_id: concursoId, codigo, nivel_arvore: 3, nome: codigo, pai_id: paiId, faixa_incidencia_ref: 'B' })) });
});

describe('job conteudos.importar com falha', () => {
  it('CONTEUDO-13 a gravação que cai num pacote não deixa apostila nenhuma e, esgotadas as tentativas, a importação fica "falhou" com auditoria', async () => {
    // 60 apostilas: dois pacotes, e a queda vem com o primeiro já gravado na transação.
    const arquivos = codigos.flatMap((codigo) => ['Iniciante', 'Canonica'].map((trilha) => ({ nome: `Apostila_${trilha}_Kofi_${codigo}.md`, conteudo: `# ${trilha} ${codigo}` })));
    const id = await criarImportacao({ concursoId, adminId, arquivoNome: '60 arquivos .md', conteudo: JSON.stringify(arquivos), totalLinhas: 60, tipo: 'conteudos' });
    if (id === null) throw new Error('já havia uma importação em andamento');
    const gravadas = async () => [await obterPrisma().conteudos.count({ where: { concurso_id: concursoId } }), await obterPrisma().conteudo_assuntos.count({ where: { conteudos: { concurso_id: concursoId } } })];

    for (const tentativa of [1, 2, 3]) {
      await expect(importarApostilas({ importacaoId: id }), `tentativa ${tentativa}`).rejects.toThrow('banco caiu');
      expect(await gravadas()).toEqual([0, 0]);
    }
    await JOB_IMPORTAR_APOSTILAS.aoEsgotar({ importacaoId: id });

    expect(await obterPrisma().importacoes.findUniqueOrThrow({ where: { id }, select: { status: true, tipo_ativo: true } })).toEqual({ status: 'falhou', tipo_ativo: 'conteudos' });
    const auditoria = await obterPrisma().auditoria.findMany({ where: { entidade_id: id }, orderBy: { created_at: 'asc' }, select: { acao: true, ator_id: true } });
    expect(auditoria).toEqual([
      { acao: 'conteudos.importacao_iniciada', ator_id: adminId },
      { acao: 'conteudos.importacao_falhou', ator_id: adminId },
    ]);

    // Um job que acorde depois da falha não grava nada.
    falha.ativa = false;
    await importarApostilas({ importacaoId: id });
    expect(await gravadas()).toEqual([0, 0]);
  });
});
