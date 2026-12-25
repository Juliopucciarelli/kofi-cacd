import { criarImportacao, obterPrisma } from '@kofi/db';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { criarConcursoEAdmin } from '../../teste/importacao.ts';
import { importarQuestoes, JOB_IMPORTAR_QUESTOES } from './questoes-importar.ts';

// O banco cai depois do 1º pacote de 500: o aviso de avanço lança dentro da transação das questões.
const queda = vi.hoisted(() => ({ depoisDoPacote: 1 }));
vi.mock('@kofi/db', async (original) => {
  const banco = await original<typeof import('@kofi/db')>();
  const avancar = vi.fn(async (id: string, pacotes: number) =>
    pacotes === queda.depoisDoPacote ? Promise.reject(new Error('conexão perdida no meio da gravação')) : banco.registrarAvancoImportacao(id, pacotes),
  );
  return { ...banco, registrarAvancoImportacao: avancar };
});

let contexto: { concursoId: string; adminId: string; sigla: string };

beforeAll(async () => {
  const { concursoId, adminId } = await criarConcursoEAdmin('QFALHA');
  const prisma = obterPrisma();
  const frente = await prisma.assuntos.create({ data: { concurso_id: concursoId, codigo: 'F', nivel_arvore: 1, nome: 'Frente' } });
  const item = await prisma.assuntos.create({ data: { concurso_id: concursoId, codigo: 'I', nivel_arvore: 2, nome: 'Item', pai_id: frente.id } });
  await prisma.assuntos.create({ data: { concurso_id: concursoId, codigo: 'S1', nivel_arvore: 3, nome: 'S1', pai_id: item.id, faixa_incidencia_ref: 'A' } });
  contexto = { concursoId, adminId, sigla: (await prisma.concursos.findUniqueOrThrow({ where: { id: concursoId } })).sigla };
});

/** 600 questões certo/errado: dois pacotes, para a queda vir com o primeiro já gravado na transação. */
function arquivo(): string {
  const cabecalho = '"codigo","concurso_sigla","banca_sigla","assuntos_codigos","categoria_origem","tipo","enunciado","gabarito","classificacao"';
  const linhas = Array.from({ length: 600 }, (_, i) => `"F${i}","${contexto.sigla}","","S1","cacd_oficial","certo_errado","Item ${i}","C","nuclear_direta"`);
  return `${[cabecalho, ...linhas].join('\r\n')}\r\n`;
}

describe('job questoes.importar com falha', () => {
  it('IMPQ-16 a gravação que cai no meio não deixa questão nenhuma e, esgotadas as tentativas, a importação fica "Falhou" com auditoria', async () => {
    const { concursoId, adminId } = contexto;
    const conteudo = arquivo();
    const id = (await criarImportacao({ concursoId, adminId, arquivoNome: 'questoes.csv', conteudo, totalLinhas: 600, tipo: 'questoes' })) ?? '';
    const questoesDoConcurso = () => obterPrisma().questoes.count({ where: { concurso_id: concursoId } });

    for (let tentativa = 1; tentativa <= 3; tentativa += 1) {
      await expect(importarQuestoes({ importacaoId: id })).rejects.toThrow('conexão perdida');
      expect([await questoesDoConcurso(), await obterPrisma().questao_assuntos.count({ where: { questoes: { concurso_id: concursoId } } })]).toEqual([0, 0]);
    }
    await JOB_IMPORTAR_QUESTOES.aoEsgotar({ importacaoId: id });

    const importacao = await obterPrisma().importacoes.findUniqueOrThrow({ where: { id } });
    expect(importacao).toMatchObject({ status: 'falhou', tipo_ativo: 'questoes', conteudo, arquivo_nome: 'questoes.csv' });
    expect(importacao.finalizado_em).toBeInstanceOf(Date);
    const acoes = await obterPrisma().auditoria.findMany({ where: { entidade_id: id }, orderBy: { created_at: 'asc' }, select: { acao: true, ator_id: true } });
    expect(acoes).toEqual([
      { acao: 'questoes.importacao_iniciada', ator_id: adminId },
      { acao: 'questoes.importacao_falhou', ator_id: adminId },
    ]);

    // Um job que acorde depois da falha não grava nada.
    queda.depoisDoPacote = 0;
    await importarQuestoes({ importacaoId: id });
    expect(await questoesDoConcurso()).toBe(0);
  });
});
