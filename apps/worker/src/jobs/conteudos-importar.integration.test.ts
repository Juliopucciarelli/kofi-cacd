import { criarImportacao, obterPrisma } from '@kofi/db';
import { beforeEach, describe, expect, it } from 'vitest';
import { criarConcursoEAdmin } from '../../teste/importacao.ts';
import { importarApostilas } from './conteudos-importar.ts';

let concursoId: string;
let adminId: string;
let subtopicoIds: Record<string, string>;

type Arquivo = { nome: string; conteudo: string };

const iniciante = (subtopico: string, conteudo = `# Iniciante ${subtopico}\n\nTexto.`): Arquivo => ({ nome: `Apostila_Iniciante_Kofi_${subtopico}.md`, conteudo });
const avancada = (subtopico: string, conteudo = `# Avançada ${subtopico}\n\nTexto.`): Arquivo => ({ nome: `Apostila_Canonica_Kofi_${subtopico}.md`, conteudo });

/** Confirma o envio como a rota faz: a importação "em andamento" com a lista de arquivos guardada. */
async function confirmar(arquivos: Arquivo[]): Promise<string> {
  const id = await criarImportacao({ concursoId, adminId, arquivoNome: `${arquivos.length} arquivos .md`, conteudo: JSON.stringify(arquivos), totalLinhas: arquivos.length, tipo: 'conteudos' });
  if (id === null) throw new Error('já havia uma importação em andamento');
  return id;
}

/** Confirma o envio e roda o job sobre ele. */
async function importar(arquivos: Arquivo[]): Promise<string> {
  const id = await confirmar(arquivos);
  await importarApostilas({ importacaoId: id });
  return id;
}

const apostilas = () => obterPrisma().conteudos.findMany({ where: { concurso_id: concursoId }, include: { conteudo_assuntos: true }, orderBy: { codigo: 'asc' } });
const resultado = (importacaoId: string) => obterPrisma().importacoes.findUniqueOrThrow({ where: { id: importacaoId } });

beforeEach(async () => {
  ({ concursoId, adminId } = await criarConcursoEAdmin('CJOB'));
  const prisma = obterPrisma();
  // Frente e item, cada um filho do anterior; os 30 subtópicos ficam sob o item.
  let paiId: string | null = null;
  for (const [nivel, codigo] of [[1, 'FRENTE'], [2, 'ITEM']] as const) {
    ({ id: paiId } = await prisma.assuntos.create({ data: { concurso_id: concursoId, codigo, nivel_arvore: nivel, nome: codigo, pai_id: paiId }, select: { id: true } }));
  }
  const codigos = Array.from({ length: 30 }, (_, i) => `S${i + 1}`);
  await prisma.assuntos.createMany({ data: codigos.map((codigo) => ({ concurso_id: concursoId, codigo, nivel_arvore: 3, nome: codigo, pai_id: paiId, faixa_incidencia_ref: 'A' })) });
  const criados = await prisma.assuntos.findMany({ where: { concurso_id: concursoId, nivel_arvore: 3 }, select: { id: true, codigo: true } });
  subtopicoIds = Object.fromEntries(criados.map(({ id, codigo }) => [codigo, id]));
});

describe('job conteudos.importar', () => {
  it('CONTEUDO-08 grava as apostilas em pacotes de 50, termina "concluida" com as contagens e registra o avanço dos pacotes', async () => {
    const arquivos = Object.keys(subtopicoIds).flatMap((codigo) => [iniciante(codigo), avancada(codigo)]);
    const id = await importar(arquivos);

    expect(await resultado(id)).toMatchObject({
      status: 'concluida',
      pacotes_total: 2,
      pacotes_processados: 2,
      linhas_inseridas: 60,
      linhas_atualizadas: 0,
      linhas_mantidas: 0,
      linhas_erro: 0,
    });
    expect(await obterPrisma().conteudos.count({ where: { concurso_id: concursoId } })).toBe(60);
  });

  it('CONTEUDO-09 grava a apostila nova com o código, a trilha, o título, o Markdown sem o BOM, a duração, publicada, na versão 1 e ligada só ao subtópico do nome', async () => {
    const corpo = `#   Diplomacia e Estado  \n\n${'palavra '.repeat(1200)}`;
    await importar([avancada('S7', `\uFEFF${corpo}`)]);

    const [apostila, ...outras] = await apostilas();
    expect(outras).toEqual([]);
    expect(apostila).toMatchObject({
      codigo: 'S7-AVANCADO',
      trilha: 'avancado',
      titulo: 'Diplomacia e Estado',
      corpo_md: corpo,
      duracao_estimada_min: 10,
      status: 'publicado',
      versao: 1,
      amostra_free: false,
    });
    expect(apostila?.conteudo_assuntos.map(({ assunto_id }) => assunto_id)).toEqual([subtopicoIds.S7]);
  });

  it('CONTEUDO-02 grava só os arquivos válidos e guarda os recusados com o nome e o motivo no resultado da importação', async () => {
    const id = await importar([iniciante('S1'), iniciante('S99'), avancada('S2', 'Sem título'), { nome: 'Resumo.md', conteudo: '# Resumo' }]);

    expect((await apostilas()).map(({ codigo }) => codigo)).toEqual(['S1-INICIANTE']);
    expect(await resultado(id)).toMatchObject({
      status: 'concluida',
      linhas_inseridas: 1,
      linhas_erro: 3,
      log_erros_json: [
        { arquivo: 'Apostila_Iniciante_Kofi_S99.md', motivo: 'Subtópico que não existe no Raio X do concurso' },
        { arquivo: 'Apostila_Canonica_Kofi_S2.md', motivo: 'Sem título (# ) na primeira linha' },
        { arquivo: 'Resumo.md', motivo: 'Nome fora do padrão' },
      ],
    });
  });

  it('CONTEUDO-10 a apostila que já existe com outro Markdown troca título, Markdown e duração, soma 1 à versão e mantém status, amostra_free e vínculo', async () => {
    await importar([iniciante('S3', '# Antes\n\nTexto curto.')]);
    const prisma = obterPrisma();
    const [antes] = await apostilas();
    await prisma.conteudos.update({ where: { id: antes?.id }, data: { status: 'arquivado', amostra_free: true, versao: 4 } });

    const novo = `# Depois\n\n${'palavra '.repeat(1500)}`;
    const id = await importar([iniciante('S3', novo)]);

    const [depois] = await apostilas();
    expect(depois).toMatchObject({ id: antes?.id, titulo: 'Depois', corpo_md: novo, duracao_estimada_min: 10, versao: 5, status: 'arquivado', amostra_free: true });
    expect(depois?.updated_at.getTime()).toBeGreaterThan(antes?.updated_at.getTime() ?? Infinity);
    expect(depois?.conteudo_assuntos.map(({ assunto_id }) => assunto_id)).toEqual([subtopicoIds.S3]);
    expect(await resultado(id)).toMatchObject({ linhas_inseridas: 0, linhas_atualizadas: 1, linhas_mantidas: 0 });
  });

  it('CONTEUDO-11 a apostila que já existe com o mesmo Markdown não muda nada, nem o updated_at, e conta como mantida', async () => {
    await importar([avancada('S4', '# Igual\n\nTexto.')]);
    const [antes] = await apostilas();

    const id = await importar([avancada('S4', '\uFEFF# Igual\n\nTexto.')]);

    expect(await apostilas()).toEqual([antes]);
    expect(await resultado(id)).toMatchObject({ status: 'concluida', linhas_inseridas: 0, linhas_atualizadas: 0, linhas_mantidas: 1 });
  });

  it('CONTEUDO-12 as apostilas do concurso que não vieram no envio ficam sem nenhuma alteração', async () => {
    await importar([iniciante('S5'), avancada('S5'), iniciante('S6')]);
    const antes = await apostilas();

    await importar([iniciante('S6', '# Nova versão da S6')]);

    const depois = await apostilas();
    expect(depois.filter(({ codigo }) => codigo !== 'S6-INICIANTE')).toEqual(antes.filter(({ codigo }) => codigo !== 'S6-INICIANTE'));
    expect(depois.map(({ codigo }) => codigo)).toEqual(['S5-AVANCADO', 'S5-INICIANTE', 'S6-INICIANTE']);
  });

  it('CONTEUDO-23 a importação confirmada e concluída grava conteudos.importacao_iniciada e conteudos.importacao_concluida em nome do Admin, com as contagens', async () => {
    await importar([iniciante('S8', '# Antes')]);
    const id = await importar([iniciante('S8', '# Depois'), iniciante('S9'), avancada('S99')]);

    const auditoria = await obterPrisma().auditoria.findMany({ where: { entidade_id: id }, orderBy: { created_at: 'asc' }, select: { acao: true, ator_id: true, depois_json: true } });
    expect(auditoria).toEqual([
      { acao: 'conteudos.importacao_iniciada', ator_id: adminId, depois_json: { concursoId, arquivoNome: '3 arquivos .md', totalLinhas: 3 } },
      { acao: 'conteudos.importacao_concluida', ator_id: adminId, depois_json: { concursoId, criados: 1, alterados: 1, mantidos: 0, recusados: 1 } },
    ]);
  });

  it('CONTEUDO-02 o job valida contra o Raio X de quando roda: um subtópico removido depois da confirmação vira recusa', async () => {
    const id = await confirmar([iniciante('S1'), iniciante('S2')]);
    await obterPrisma().assuntos.delete({ where: { id: subtopicoIds.S2 } });
    await importarApostilas({ importacaoId: id });

    expect((await apostilas()).map(({ codigo }) => codigo)).toEqual(['S1-INICIANTE']);
    expect(await resultado(id)).toMatchObject({
      log_erros_json: [{ arquivo: 'Apostila_Iniciante_Kofi_S2.md', motivo: 'Subtópico que não existe no Raio X do concurso' }],
    });
  });
});
