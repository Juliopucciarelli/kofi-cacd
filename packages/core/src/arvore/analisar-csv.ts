import { FAIXAS, type Faixa, ROTULOS_FAIXA } from './faixas.js';
import type { LinhaCsv } from './ler-csv.js';
import { type AssuntoDaArvore, type LinhaRecusada, validarLinhas } from './validar-linhas.js';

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

const mudou = (novo: AssuntoDaArvore, atual: AssuntoDaArvore): boolean => CAMPOS_COMPARADOS.some((campo) => novo[campo] !== atual[campo]);

/**
 * Valida o CSV lido e compara as linhas aceitas com os assuntos do concurso: o que é novo, o que muda,
 * o que fica igual, o que está no banco sem vir no arquivo e o que foi recusado (ARVORE-02, ARVORE-08,
 * ARVORE-09). Nada aqui grava.
 */
export function analisarCsvArvore(linhas: readonly LinhaCsv[], existentes: readonly AssuntoDaArvore[]): AnaliseArvore {
  const atuais = new Map(existentes.map((assunto) => [assunto.codigo, assunto]));
  const { validas, recusadas, paisDeduzidos, codigosDoArquivo } = validarLinhas(linhas, existentes);

  const novos: AssuntoDaArvore[] = [];
  const alterados: AssuntoDaArvore[] = [];
  let iguais = 0;
  for (const assunto of validas) {
    const atual = atuais.get(assunto.codigo);
    if (!atual) novos.push(assunto);
    else if (mudou(assunto, atual)) alterados.push(assunto);
    else iguais += 1;
  }

  const subtopicos = validas.filter((assunto) => assunto.nivel_arvore === 3);
  return {
    novos,
    alterados,
    iguais,
    ausentes: existentes.filter((assunto) => !codigosDoArquivo.has(assunto.codigo)).map((assunto) => assunto.codigo),
    recusadas,
    paisDeduzidos,
    porFaixa: FAIXAS.map((faixa) => ({
      faixa,
      rotulo: ROTULOS_FAIXA[faixa],
      total: subtopicos.filter((assunto) => assunto.faixa_incidencia_ref === faixa).length,
    })),
  };
}
