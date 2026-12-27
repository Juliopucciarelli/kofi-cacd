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
