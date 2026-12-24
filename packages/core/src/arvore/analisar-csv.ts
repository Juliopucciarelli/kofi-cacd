import { FAIXAS, type Faixa, ROTULOS_FAIXA } from './faixas.js';
import type { LinhaCsv } from './ler-csv.js';

/** Um assunto como a importação o compara e grava: os campos de `assuntos`, com o pai pelo código. */
export interface AssuntoDaArvore {
  codigo: string;
  pai_codigo: string | null;
  nivel_arvore: number;
  ordem: number;
  ordem_edital: number;
  nome: string;
  codigo_edital_literal: string | null;
  escopo_fase: string;
  incidencia_2003_2018: number;
  incidencia_2024_2026: number;
  incidencia_discursivas: number;
  incidencia_propria: number;
  incidencia_indice_peso_total: number;
  faixa_incidencia_ref: string | null;
  alvo_acerto: number;
  min_respostas: number;
  janela: number;
  descritor_analitico: string | null;
  fronteira_entra: string | null;
  fronteira_exclui: string | null;
  bibliografia_primaria_md: string | null;
}

/** Uma linha recusada: o número da linha no arquivo, a coluna e o motivo (ARVORE-02). */
export interface LinhaRecusada {
  linha: number;
  coluna: string;
  motivo: string;
}

export interface AnaliseArvore {
  novos: AssuntoDaArvore[];
  alterados: AssuntoDaArvore[];
  iguais: number;
  /** Códigos do banco que não vieram no arquivo; ficam como estão (ARVORE-08). */
  ausentes: string[];
  recusadas: LinhaRecusada[];
  paisDeduzidos: number;
  porFaixa: { faixa: Faixa; rotulo: string; total: number }[];
}

const CAMPOS_COMPARADOS = [
  'pai_codigo',
  'nivel_arvore',
  'ordem',
  'ordem_edital',
  'nome',
  'codigo_edital_literal',
  'escopo_fase',
  'incidencia_2003_2018',
  'incidencia_2024_2026',
  'incidencia_discursivas',
  'incidencia_propria',
  'incidencia_indice_peso_total',
  'faixa_incidencia_ref',
  'alvo_acerto',
  'min_respostas',
  'janela',
  'descritor_analitico',
  'fronteira_entra',
  'fronteira_exclui',
  'bibliografia_primaria_md',
] as const satisfies readonly (keyof AssuntoDaArvore)[];

/** Padrões da tabela quando a coluna vem vazia (ARVORE-06). */
const PADRAO = { alvo_acerto: 95, min_respostas: 10, janela: 20 } as const;

const texto = (valor: string | undefined): string | null => {
  const limpo = (valor ?? '').trim();
  return limpo === '' ? null : limpo;
};

const numero = (valor: string | undefined, padrao = 0): number => {
  const limpo = (valor ?? '').trim();
  return limpo === '' ? padrao : Number(limpo);
};

/** A linha do CSV com os nomes e os tipos de `assuntos`; `ordem_edital` é a posição da linha (ARVORE-05). */
function assuntoDaLinha(valores: LinhaCsv['valores'], posicao: number): AssuntoDaArvore {
  return {
    codigo: (valores.codigo ?? '').trim(),
    pai_codigo: texto(valores.pai_codigo),
    nivel_arvore: numero(valores.nivel_arvore),
    ordem: numero(valores.ordem),
    ordem_edital: posicao,
    nome: (valores.nome ?? '').trim(),
    codigo_edital_literal: texto(valores.codigo_edital_literal),
    escopo_fase: (valores.escopo_fase ?? '').trim(),
    incidencia_2003_2018: numero(valores.incidencia_2003_2018),
    incidencia_2024_2026: numero(valores.incidencia_2024_2026),
    incidencia_discursivas: numero(valores.incidencia_discursivas),
    incidencia_propria: numero(valores.incidencia_propria_tps),
    incidencia_indice_peso_total: numero(valores.incidencia_indice_peso_total),
    faixa_incidencia_ref: texto(valores.faixa_incidencia_ref),
    alvo_acerto: numero(valores.alvo_acerto, PADRAO.alvo_acerto),
    min_respostas: numero(valores.min_respostas, PADRAO.min_respostas),
    janela: numero(valores.janela, PADRAO.janela),
    descritor_analitico: texto(valores.descritor_analitico),
    fronteira_entra: texto(valores.fronteira_entra),
    fronteira_exclui: texto(valores.fronteira_exclui),
    bibliografia_primaria_md: texto(valores.bibliografia_primaria_md),
  };
}

const mudou = (novo: AssuntoDaArvore, atual: AssuntoDaArvore): boolean => CAMPOS_COMPARADOS.some((campo) => novo[campo] !== atual[campo]);

/**
 * Compara o CSV lido com os assuntos do concurso: o que é novo, o que muda, o que fica igual e o que
 * está no banco sem vir no arquivo (ARVORE-02, ARVORE-08, ARVORE-09). Nada aqui grava.
 */
export function analisarCsvArvore(linhas: readonly LinhaCsv[], existentes: readonly AssuntoDaArvore[]): AnaliseArvore {
  const atuais = new Map(existentes.map((assunto) => [assunto.codigo, assunto]));
  const validos = linhas.map((linha, i) => assuntoDaLinha(linha.valores, i + 1));

  const novos: AssuntoDaArvore[] = [];
  const alterados: AssuntoDaArvore[] = [];
  let iguais = 0;
  for (const assunto of validos) {
    const atual = atuais.get(assunto.codigo);
    if (!atual) novos.push(assunto);
    else if (mudou(assunto, atual)) alterados.push(assunto);
    else iguais += 1;
  }

  const noArquivo = new Set(validos.map((assunto) => assunto.codigo));
  const subtopicos = validos.filter((assunto) => assunto.nivel_arvore === 3);
  return {
    novos,
    alterados,
    iguais,
    ausentes: existentes.filter((assunto) => !noArquivo.has(assunto.codigo)).map((assunto) => assunto.codigo),
    recusadas: [],
    paisDeduzidos: 0,
    porFaixa: FAIXAS.map((faixa) => ({
      faixa,
      rotulo: ROTULOS_FAIXA[faixa],
      total: subtopicos.filter((assunto) => assunto.faixa_incidencia_ref === faixa).length,
    })),
  };
}
