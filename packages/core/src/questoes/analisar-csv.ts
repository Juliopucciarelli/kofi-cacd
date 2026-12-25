import type { LinhaCsv } from '../importacao/ler-csv.js';
import type { LinhaRecusada } from '../importacao/linha-recusada.js';
import {
  CATEGORIAS_ORIGEM,
  type CategoriaOrigem,
  type QuestaoDaImportacao,
  type ReferenciasImportacao,
  TIPOS_QUESTAO,
  type TipoQuestao,
  validarLinhasQuestoes,
} from './validar-linhas.js';

interface GabaritoTrocado {
  codigo: string;
  /** Nulo quando a questão era discursiva. */
  anterior: string | null;
  /** Nulo quando a questão passa a discursiva. */
  novo: string | null;
}

export interface AnaliseQuestoes {
  novas: QuestaoDaImportacao[];
  alteradas: QuestaoDaImportacao[];
  iguais: number;
  /** Quantas questões do concurso não vieram no arquivo; ficam como estão (IMPQ-08). */
  ausentes: number;
  gabaritosTrocados: GabaritoTrocado[];
  /** As válidas do arquivo por tipo e por origem (IMPQ-02). */
  porTipo: Record<TipoQuestao, number>;
  porOrigem: Record<CategoriaOrigem, number>;
  recusadas: LinhaRecusada[];
}

/** Igualdade por valor; nos objetos, as chaves em qualquer ordem, porque o `jsonb` do banco as reordena. */
function mesmoValor(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, i) => mesmoValor(item, b[i]));
  }
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const chavesA = Object.keys(a);
  const objetoB = b as Record<string, unknown>;
  return chavesA.length === Object.keys(b).length && chavesA.every((chave) => chave in objetoB && mesmoValor((a as Record<string, unknown>)[chave], objetoB[chave]));
}

/** O principal primeiro e os demais por código, como o banco os devolve. */
const subtopicosEmOrdem = ([principal, ...demais]: readonly string[]): string[] => (principal === undefined ? [] : [principal, ...[...demais].sort()]);

const mudou = (nova: QuestaoDaImportacao, atual: QuestaoDaImportacao): boolean =>
  !mesmoValor({ ...nova, assuntos_codigos: subtopicosEmOrdem(nova.assuntos_codigos) }, { ...atual, assuntos_codigos: subtopicosEmOrdem(atual.assuntos_codigos) });

const contarPor = <T extends string>(lista: readonly T[], valores: readonly T[]): Record<T, number> =>
  Object.fromEntries(lista.map((item) => [item, valores.filter((valor) => valor === item).length])) as Record<T, number>;

/**
 * Valida o CSV lido e compara as linhas aceitas com as questões do concurso: o que é novo, o que muda,
 * o que fica igual, o que está no banco sem vir no arquivo, os gabaritos trocados e o que foi recusado
 * (IMPQ-02, IMPQ-08 a IMPQ-10). Nada aqui grava (IMPQ-03).
 */
export function analisarCsvQuestoes(linhas: readonly LinhaCsv[], existentes: readonly QuestaoDaImportacao[], referencias: ReferenciasImportacao): AnaliseQuestoes {
  const atuais = new Map(existentes.map((questao) => [questao.codigo, questao]));
  const { validas, recusadas, codigosDoArquivo } = validarLinhasQuestoes(linhas, referencias);

  const novas: QuestaoDaImportacao[] = [];
  const alteradas: QuestaoDaImportacao[] = [];
  const gabaritosTrocados: GabaritoTrocado[] = [];
  let iguais = 0;
  for (const questao of validas) {
    const atual = atuais.get(questao.codigo);
    if (!atual) novas.push(questao);
    else if (mudou(questao, atual)) {
      alteradas.push(questao);
      if (questao.gabarito !== atual.gabarito) gabaritosTrocados.push({ codigo: questao.codigo, anterior: atual.gabarito, novo: questao.gabarito });
    } else iguais += 1;
  }

  return {
    novas,
    alteradas,
    iguais,
    ausentes: existentes.filter((questao) => !codigosDoArquivo.has(questao.codigo)).length,
    gabaritosTrocados,
    porTipo: contarPor(TIPOS_QUESTAO, validas.map(({ tipo }) => tipo)),
    porOrigem: contarPor(CATEGORIAS_ORIGEM, validas.map(({ categoria_origem }) => categoria_origem)),
    recusadas,
  };
}
