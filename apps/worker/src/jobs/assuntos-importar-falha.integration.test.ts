import { criarImportacao, obterPrisma } from '@kofi/db';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { criarConcursoEAdmin } from '../../teste/importacao.ts';
import { importarAssuntos, JOB_IMPORTAR_ASSUNTOS } from './assuntos-importar.ts';

// A gravação cai no 2º pacote: o avanço do 2º pacote lança, dentro da transação dos assuntos.
vi.mock('@kofi/db', async (original) => {
  const real = await original<typeof import('@kofi/db')>();
  return {
    ...real,
    registrarAvancoImportacao: async (id: string, processados: number) => {
      if (processados === 2) throw new Error('queda simulada no 2º pacote');
      await real.registrarAvancoImportacao(id, processados);
    },
  };
});

const CSV =
  '\uFEFF"codigo","pai_codigo","nivel_arvore","ordem","nome","escopo_fase","faixa_incidencia_ref"\r\n' +
  '"F1","","1","1","Frente","1a_fase_tps",""\r\n' +
  '"F1.1","F1","2","1","Item","1a_fase_tps",""\r\n' +
  '"F1.1.1","F1.1","3","1","Subtópico","1a_fase_tps","A"\r\n';

let concursoId: string;
let adminId: string;

beforeEach(async () => {
  ({ concursoId, adminId } = await criarConcursoEAdmin('FALHA'));
});

describe('job assuntos.importar com falha', () => {
  it('ARVORE-16 a gravação que cai no meio não deixa linha nenhuma e, esgotadas as tentativas, a importação fica "falhou" com auditoria', async () => {
    const id = (await criarImportacao({ concursoId, adminId, arquivoNome: 'arvore.csv', conteudo: CSV, totalLinhas: 3 })) ?? '';
    for (let tentativa = 0; tentativa < 3; tentativa += 1) {
      await expect(importarAssuntos({ importacaoId: id })).rejects.toThrow('queda simulada');
      expect(await obterPrisma().assuntos.count({ where: { concurso_id: concursoId } })).toBe(0);
    }
    expect((await obterPrisma().importacoes.findUniqueOrThrow({ where: { id } })).status).toBe('em_andamento');

    await JOB_IMPORTAR_ASSUNTOS.aoEsgotar({ importacaoId: id });
    const importacao = await obterPrisma().importacoes.findUniqueOrThrow({ where: { id } });
    expect(importacao).toMatchObject({ status: 'falhou', conteudo: CSV, arquivo_nome: 'arvore.csv' });
    expect(importacao.finalizado_em).toBeInstanceOf(Date);
    expect(await obterPrisma().assuntos.count({ where: { concurso_id: concursoId } })).toBe(0);

    const auditoria = await obterPrisma().auditoria.findMany({ where: { entidade_id: id }, orderBy: { created_at: 'asc' } });
    expect(auditoria.map((linha) => [linha.acao, linha.ator_id, linha.entidade])).toEqual([
      ['assuntos.importacao_iniciada', adminId, 'importacoes'],
      ['assuntos.importacao_falhou', adminId, 'importacoes'],
    ]);
    expect(auditoria[1]?.depois_json).toEqual({ concursoId });

    // Um job que acorde depois disso não grava nada.
    await importarAssuntos({ importacaoId: id });
    expect(await obterPrisma().assuntos.count({ where: { concurso_id: concursoId } })).toBe(0);
  });
});
