import { FAIXAS } from './faixas.js';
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

/** Padrões da tabela quando a coluna vem vazia (ARVORE-06). */
const PADRAO = { alvo_acerto: 95, min_respostas: 10, janela: 20 } as const;
const ESCOPOS = ['1a_fase_tps', '1a_e_2a_fase', '2a_fase_exclusiva'];
const COLUNAS_INCIDENCIA = ['incidencia_2003_2018', 'incidencia_2024_2026', 'incidencia_discursivas', 'incidencia_propria_tps', 'incidencia_indice_peso_total'];
/** Colunas inteiras sem regra própria na spec: só o tipo é conferido, para o banco não recusar a gravação. */
const COLUNAS_INTEIRAS = ['ordem', 'min_respostas', 'janela'];
/** O maior valor que a coluna do banco guarda (`integer`, `numeric(10,2)` e `smallint`): acima dele, a linha é recusada (ARVORE-31). */
const MAXIMO_DA_COLUNA: Record<string, number> = {
  ordem: 2_147_483_647,
  incidencia_2003_2018: 2_147_483_647,
  incidencia_2024_2026: 2_147_483_647,
  incidencia_discursivas: 2_147_483_647,
  incidencia_propria_tps: 99_999_999,
  incidencia_indice_peso_total: 99_999_999,
  min_respostas: 32_767,
  janela: 32_767,
};

const MOTIVO_SEM_PAI = 'Pai não informado';
const MOTIVO_SEM_FAIXA = 'Subtópico sem faixa de incidência A, B, C ou D';
const MOTIVO_NIVEL_IMUTAVEL = 'O nível de um assunto existente não muda pela importação';

const limpo = (valor: string | undefined): string => (valor ?? '').trim();
const texto = (valor: string | undefined): string | null => limpo(valor) || null;
const numero = (valor: string | undefined, padrao = 0): number => (limpo(valor) === '' ? padrao : Number(limpo(valor)));
const inteiroOuVazio = (valor: string | undefined): boolean => /^\d*$/.test(limpo(valor));

/** A linha do CSV com os nomes e os tipos de `assuntos`; `ordem_edital` é a posição da linha (ARVORE-05). */
function assuntoDaLinha(valores: LinhaCsv['valores'], posicao: number): AssuntoDaArvore {
  return {
    codigo: limpo(valores.codigo),
    pai_codigo: texto(valores.pai_codigo),
    nivel_arvore: numero(valores.nivel_arvore),
    ordem: numero(valores.ordem),
    ordem_edital: posicao,
    nome: limpo(valores.nome),
    codigo_edital_literal: texto(valores.codigo_edital_literal),
    escopo_fase: limpo(valores.escopo_fase),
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

type Erro = [coluna: string, motivo: string];

/** O primeiro erro dos campos da própria linha, sem olhar o pai (ARVORE-12, ARVORE-13, ARVORE-30). */
function erroDosCampos(valores: LinhaCsv['valores'], assunto: AssuntoDaArvore, existente: AssuntoDaArvore | undefined): Erro | null {
  if (assunto.codigo === '') return ['codigo', 'Código vazio'];
  if (assunto.codigo.length > 64) return ['codigo', 'Código com mais de 64 caracteres'];
  if (assunto.nome === '') return ['nome', 'Nome vazio'];
  if (assunto.nome.length > 1000) return ['nome', 'Nome com mais de 1000 caracteres'];
  if (![1, 2, 3].includes(assunto.nivel_arvore) || !/^\d+$/.test(limpo(valores.nivel_arvore))) return ['nivel_arvore', 'Nível fora de 1 a 3'];
  if (existente && existente.nivel_arvore !== assunto.nivel_arvore) return ['nivel_arvore', MOTIVO_NIVEL_IMUTAVEL];
  if ((assunto.codigo_edital_literal ?? '').length > 120) return ['codigo_edital_literal', 'Código do edital com mais de 120 caracteres'];
  if (!ESCOPOS.includes(assunto.escopo_fase)) return ['escopo_fase', `Escopo fora de ${ESCOPOS.join(', ')}`];
  const incidencia = COLUNAS_INCIDENCIA.find((coluna) => !inteiroOuVazio(valores[coluna]));
  if (incidencia) return [incidencia, 'Incidência que não é inteiro maior ou igual a zero'];
  if (!inteiroOuVazio(valores.alvo_acerto) || assunto.alvo_acerto < 1 || assunto.alvo_acerto > 100) return ['alvo_acerto', 'Alvo de acerto fora de 1 a 100'];
  const inteira = COLUNAS_INTEIRAS.find((coluna) => !inteiroOuVazio(valores[coluna]));
  if (inteira) return [inteira, 'Valor que não é inteiro maior ou igual a zero'];
  const acima = Object.entries(MAXIMO_DA_COLUNA).find(([coluna, maximo]) => numero(valores[coluna]) > maximo);
  if (acima) return [acima[0], `Valor acima de ${acima[1]}`];
  const faixa = assunto.faixa_incidencia_ref;
  const faixaValida = faixa !== null && (FAIXAS as readonly string[]).includes(faixa);
  if (assunto.nivel_arvore === 3 && !faixaValida) return ['faixa_incidencia_ref', MOTIVO_SEM_FAIXA];
  if (faixa !== null && !faixaValida) return ['faixa_incidencia_ref', 'Faixa de incidência fora de A, B, C ou D'];
  return null;
}

interface Candidata {
  numero: number;
  valores: LinhaCsv['valores'];
  assunto: AssuntoDaArvore;
}

const semEspacos = (valor: string) => valor.replace(/\s+/g, '');

/**
 * O pai de um item (nível 2) sem `pai_codigo`: a frente cujo código do edital, sem espaços, é o
 * prefixo comum dos códigos dos filhos antes do "-" (ARVORE-10). Sem filhos, com prefixos diferentes
 * ou sem frente correspondente, não há pai (ARVORE-11).
 */
function paiDeduzido(item: Candidata, candidatas: readonly Candidata[], frentesPorLiteral: ReadonlyMap<string, string>): string | null {
  const prefixos = new Set(
    candidatas.filter((outra) => outra.assunto.pai_codigo === item.assunto.codigo).map(({ assunto }) => (assunto.codigo.includes('-') ? assunto.codigo.split('-')[0] : '')),
  );
  const [prefixo] = [...prefixos];
  if (prefixos.size !== 1 || !prefixo) return null;
  return frentesPorLiteral.get(prefixo) ?? null;
}

export interface LinhasValidadas {
  /** As linhas aceitas, na ordem do arquivo, com o pai deduzido já preenchido. */
  validas: AssuntoDaArvore[];
  recusadas: LinhaRecusada[];
  paisDeduzidos: number;
  /** Todos os códigos do arquivo, aceitos ou não. */
  codigosDoArquivo: Set<string>;
}

/** Valida cada linha contra o arquivo e o banco do concurso: campos, pai, dedução do pai e recusa em cascata (ARVORE-10 a ARVORE-14, ARVORE-30). */
export function validarLinhas(linhas: readonly LinhaCsv[], existentes: readonly AssuntoDaArvore[]): LinhasValidadas {
  const doBanco = new Map(existentes.map((assunto) => [assunto.codigo, assunto]));
  const candidatas: Candidata[] = linhas.map((linha, i) => ({ numero: linha.numero, valores: linha.valores, assunto: assuntoDaLinha(linha.valores, i + 1) }));
  const recusas = new Map<number, LinhaRecusada>();
  const recusar = (candidata: Candidata, [coluna, motivo]: Erro) => {
    if (!recusas.has(candidata.numero)) recusas.set(candidata.numero, { linha: candidata.numero, coluna, motivo });
  };

  // Campos da própria linha e código repetido: vale a primeira vez que o código aparece.
  const primeiraDoCodigo = new Map<string, Candidata>();
  for (const candidata of candidatas) {
    const primeira = primeiraDoCodigo.get(candidata.assunto.codigo);
    if (primeira) recusar(candidata, ['codigo', `Código repetido no arquivo (linha ${primeira.numero})`]);
    else if (candidata.assunto.codigo !== '') primeiraDoCodigo.set(candidata.assunto.codigo, candidata);
    const erro = erroDosCampos(candidata.valores, candidata.assunto, doBanco.get(candidata.assunto.codigo));
    if (erro) recusar(candidata, erro);
  }

  // Item sem pai: deduzido pela frente cujo código do edital bate com o prefixo dos filhos.
  const frentesPorLiteral = new Map<string, string>();
  for (const frente of [...existentes, ...candidatas.map(({ assunto }) => assunto)]) {
    if (frente.nivel_arvore === 1 && frente.codigo_edital_literal) frentesPorLiteral.set(semEspacos(frente.codigo_edital_literal), frente.codigo);
  }
  let paisDeduzidos = 0;
  for (const candidata of candidatas) {
    if (recusas.has(candidata.numero) || candidata.assunto.nivel_arvore === 1 || candidata.assunto.pai_codigo !== null) continue;
    const pai = candidata.assunto.nivel_arvore === 2 ? paiDeduzido(candidata, candidatas, frentesPorLiteral) : null;
    if (pai === null) recusar(candidata, ['pai_codigo', MOTIVO_SEM_PAI]);
    else {
      candidata.assunto.pai_codigo = pai;
      paisDeduzidos += 1;
    }
  }

  // Pai na ordem dos níveis: o pai (nível − 1) já está decidido quando o filho é conferido.
  for (const candidata of [...candidatas].sort((a, b) => a.assunto.nivel_arvore - b.assunto.nivel_arvore)) {
    if (recusas.has(candidata.numero)) continue;
    const erro = erroDoPai(candidata.assunto, primeiraDoCodigo.get(candidata.assunto.pai_codigo ?? ''), doBanco.get(candidata.assunto.pai_codigo ?? ''), recusas);
    if (erro) recusar(candidata, erro);
  }

  return {
    validas: candidatas.filter((candidata) => !recusas.has(candidata.numero)).map(({ assunto }) => assunto),
    recusadas: [...recusas.values()].sort((a, b) => a.linha - b.linha),
    paisDeduzidos,
    codigosDoArquivo: new Set(candidatas.map(({ assunto }) => assunto.codigo)),
  };
}

function erroDoPai(assunto: AssuntoDaArvore, paiNoArquivo: Candidata | undefined, paiNoBanco: AssuntoDaArvore | undefined, recusas: ReadonlyMap<number, LinhaRecusada>): Erro | null {
  if (assunto.nivel_arvore === 1) return assunto.pai_codigo === null ? null : ['pai_codigo', 'Frente (nível 1) com pai'];
  if (paiNoArquivo && recusas.has(paiNoArquivo.numero)) return ['pai_codigo', `Pai recusado (linha ${paiNoArquivo.numero})`];
  const nivelDoPai = paiNoArquivo?.assunto.nivel_arvore ?? paiNoBanco?.nivel_arvore;
  if (nivelDoPai === undefined) return ['pai_codigo', 'Pai que não existe no arquivo nem no concurso'];
  if (nivelDoPai !== assunto.nivel_arvore - 1) return ['pai_codigo', `Pai de nível ${nivelDoPai}; o de uma linha de nível ${assunto.nivel_arvore} é de nível ${assunto.nivel_arvore - 1}`];
  return null;
}
