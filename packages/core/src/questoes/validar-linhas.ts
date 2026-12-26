import type { LinhaCsv } from '../importacao/ler-csv.js';
import type { LinhaRecusada } from '../importacao/linha-recusada.js';
import { lerAlternativas, type Alternativa } from './alternativas.js';

export const TIPOS_QUESTAO = ['certo_errado', 'multipla_escolha', 'discursiva'] as const;
export type TipoQuestao = (typeof TIPOS_QUESTAO)[number];
export const CATEGORIAS_ORIGEM = ['cacd_oficial', 'mesma_banca', 'inedita'] as const;
export type CategoriaOrigem = (typeof CATEGORIAS_ORIGEM)[number];
const CLASSIFICACOES = ['nuclear_direta', 'aprofundamento', 'fronteira_transversal'] as const;
const NIVEIS = ['iniciante', 'intermediario', 'avancado'] as const;

/**
 * Uma questão como a importação a compara e grava: as colunas de `questoes`, com a banca, o edital e os
 * subtópicos pelos códigos do arquivo (o primeiro subtópico é o principal).
 */
export interface QuestaoDaImportacao {
  codigo: string;
  banca_sigla: string | null;
  edital_numero: string | null;
  assuntos_codigos: string[];
  grupo_tronco: string | null;
  categoria_origem: CategoriaOrigem;
  ano: number | null;
  fase: string | null;
  caderno: string | null;
  questao_fonte: string | null;
  numero_item: string | null;
  tipo: TipoQuestao;
  texto_base: string | null;
  referencia_texto_base: string | null;
  comando: string | null;
  enunciado: string;
  alternativas_me: Alternativa[] | null;
  imagens_media: string | null;
  gabarito: string | null;
  comentario_legado: string | null;
  comentario_cirurgico: string | null;
  ancoragem_obra_ou_norma: string | null;
  dificuldade: number | null;
  classificacao: (typeof CLASSIFICACOES)[number];
  nivel: 'iniciante' | 'avancado' | null;
  exclusiva_simulado: boolean;
  status_triagem: string | null;
  status_vigencia: string | null;
  data_avaliacao_vigencia: string | null;
  anulada: boolean;
  ativo: boolean;
  padrao_resposta: string | null;
  disciplina: string | null;
  tipo_tarefa: string | null;
  idioma_resposta: string | null;
  limite_oficial: string | null;
  valor_pontos: number | null;
  nota_atualizacao_2026: string | null;
  rubrica_analitica_nc: unknown;
  avaliacao_linguistica_banca: unknown;
  cinco_versoes_ancora: unknown;
}

/** O que a validação precisa do banco, lido pelo serviço e pelo job: o core continua puro. */
export interface ReferenciasImportacao {
  siglaConcurso: string;
  /** Códigos dos subtópicos (nível 3) do Raio X do concurso. */
  subtopicos: ReadonlySet<string>;
  bancas: ReadonlyMap<string, string>;
  editais: ReadonlyMap<string, string>;
}

/** As colunas que só a discursiva preenche (IMPQ-27, IMPQ-29). */
const COLUNAS_DISCURSIVA = [
  'padrao_resposta',
  'disciplina',
  'tipo_tarefa',
  'idioma_resposta',
  'limite_oficial',
  'valor_pontos',
  'nota_atualizacao_2026',
  'rubrica_analitica_nc',
  'avaliacao_linguistica_banca',
  'cinco_versoes_ancora',
] as const;

/** O tamanho da coluna no banco (IMPQ-12, IMPQ-28). */
const LIMITE_DA_COLUNA: Record<string, number> = {
  grupo_tronco: 80,
  fase: 80,
  caderno: 255,
  questao_fonte: 80,
  numero_item: 24,
  status_triagem: 64,
  status_vigencia: 64,
  disciplina: 64,
  tipo_tarefa: 80,
  idioma_resposta: 24,
  limite_oficial: 255,
};

const IDIOMA_PADRAO = 'pt-BR';
const CAMINHO_IMAGEM = /^media_questoes\/[^/\\;]+\.(png|jpe?g)$/;
const VALOR_PONTOS = /^\d{1,3}(\.\d{1,2})?$/;

type Valores = LinhaCsv['valores'];
type Erro = [coluna: string, motivo: string];

const limpo = (valor: string | undefined): string => (valor ?? '').trim();
const texto = (valor: string | undefined): string | null => limpo(valor) || null;
/** Texto livre gravado exato, com as quebras de linha e os espaços do arquivo (IMPQ-17); só em branco vira `null`. */
const textoExato = (valor: string | undefined): string | null => (limpo(valor) === '' ? null : (valor ?? null));
const umDe = <T extends string>(lista: readonly T[], valor: string): valor is T => (lista as readonly string[]).includes(valor);

/** `sim` ou `não`; vazio é o padrão (IMPQ-05). `undefined` quando o valor não é nenhum dos dois. */
function simOuNao(valor: string | undefined, padrao: boolean): boolean | undefined {
  const lido = limpo(valor);
  if (lido === '') return padrao;
  if (lido === 'sim') return true;
  if (lido === 'não') return false;
  return undefined;
}

function dataValida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const data = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === valor;
}

/** Lê a célula JSON; a falha nunca devolve a mensagem do erro, que traz um trecho do texto (N6). */
function lerJson(valor: string): { lido: unknown } | null {
  try {
    return { lido: JSON.parse(valor) as unknown };
  } catch {
    return null;
  }
}

const SURROGATE_SEM_PAR = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

/**
 * O que o `jsonb` do Postgres recusa e o `JSON.parse` aceita, numa chave ou num texto do valor lido:
 * o escape `\u0000` e um surrogate sem par (IMPQ-07: a linha é recusada, e o pacote não falha).
 */
function textoQueOJsonbRecusa(valor: unknown): string | null {
  const textos: string[] = [];
  const juntar = (item: unknown): void => {
    if (typeof item === 'string') textos.push(item);
    else if (Array.isArray(item)) item.forEach(juntar);
    else if (typeof item === 'object' && item !== null) {
      for (const [chave, filho] of Object.entries(item)) {
        textos.push(chave);
        juntar(filho);
      }
    }
  };
  juntar(valor);
  if (textos.some((texto) => texto.includes('\u0000'))) return 'Caractere nulo no texto';
  if (textos.some((texto) => SURROGATE_SEM_PAR.test(texto))) return 'JSON inválido';
  return null;
}

const ehObjeto = (valor: unknown): boolean => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

interface JsonDaDiscursiva {
  coluna: 'rubrica_analitica_nc' | 'avaliacao_linguistica_banca' | 'cinco_versoes_ancora';
  confere: (valor: unknown) => boolean;
  motivo: string;
}

const JSONS_DA_DISCURSIVA: JsonDaDiscursiva[] = [
  { coluna: 'rubrica_analitica_nc', confere: (valor) => Array.isArray(valor) && valor.length > 0, motivo: 'Lista JSON com ao menos um item' },
  { coluna: 'avaliacao_linguistica_banca', confere: ehObjeto, motivo: 'Objeto JSON' },
  { coluna: 'cinco_versoes_ancora', confere: (valor) => Array.isArray(valor) && valor.length === 5, motivo: 'Lista JSON com 5 itens' },
];

/** O primeiro erro das colunas comuns aos três tipos (IMPQ-12, IMPQ-14, IMPQ-25). */
function erroDasColunasComuns(valores: Valores, referencias: ReferenciasImportacao): Erro | null {
  const nula = Object.entries(valores).find(([, valor]) => valor.includes('\u0000'));
  if (nula) return [nula[0], 'Caractere nulo no texto'];
  const codigo = limpo(valores.codigo);
  if (codigo === '') return ['codigo', 'Código vazio'];
  if (codigo.length > 80) return ['codigo', 'Código com mais de 80 caracteres'];
  if (limpo(valores.concurso_sigla) !== referencias.siglaConcurso) return ['concurso_sigla', `Sigla diferente da do concurso escolhido (${referencias.siglaConcurso})`];
  const banca = limpo(valores.banca_sigla);
  if (banca !== '' && !referencias.bancas.has(banca)) return ['banca_sigla', 'Banca que não existe'];
  const edital = limpo(valores.edital_numero);
  if (edital !== '' && !referencias.editais.has(edital)) return ['edital_numero', 'Edital que não é do concurso'];
  const subtopicos = limpo(valores.assuntos_codigos).split(';').map((parte) => parte.trim()).filter(Boolean);
  if (subtopicos.length === 0) return ['assuntos_codigos', 'Sem subtópico'];
  if (new Set(subtopicos).size !== subtopicos.length) return ['assuntos_codigos', 'Subtópico repetido'];
  const fora = subtopicos.find((subtopico) => !referencias.subtopicos.has(subtopico));
  if (fora) return ['assuntos_codigos', `Código que não é subtópico do Raio X do concurso: ${fora}`];
  if (!umDe(CATEGORIAS_ORIGEM, limpo(valores.categoria_origem))) return ['categoria_origem', `Origem fora de ${CATEGORIAS_ORIGEM.join(', ')}`];
  if (!umDe(TIPOS_QUESTAO, limpo(valores.tipo))) return ['tipo', `Tipo fora de ${TIPOS_QUESTAO.join(', ')}`];
  if (limpo(valores.enunciado) === '') return ['enunciado', 'Enunciado vazio'];
  if (!umDe(CLASSIFICACOES, limpo(valores.classificacao))) return ['classificacao', `Classificação fora de ${CLASSIFICACOES.join(', ')}`];
  const nivel = limpo(valores.nivel);
  if (nivel !== '' && !umDe(NIVEIS, nivel)) return ['nivel', `Nível fora de ${NIVEIS.join(', ')}`];
  const dificuldade = limpo(valores.dificuldade);
  if (dificuldade !== '' && !/^[1-5]$/.test(dificuldade)) return ['dificuldade', 'Dificuldade fora de 1 a 5'];
  const ano = limpo(valores.ano);
  if (ano !== '' && (!/^\d{4}$/.test(ano) || Number(ano) < 1900 || Number(ano) > 2100)) return ['ano', 'Valor fora de 1900 a 2100'];
  const data = limpo(valores.data_avaliacao_vigencia);
  if (data !== '' && !dataValida(data)) return ['data_avaliacao_vigencia', 'Data fora do formato AAAA-MM-DD'];
  const booleana = (['exclusiva_simulado', 'anulada', 'ativo'] as const).find((coluna) => simOuNao(valores[coluna], true) === undefined);
  if (booleana) return [booleana, 'Valor fora de sim e não'];
  const longa = Object.entries(LIMITE_DA_COLUNA).find(([coluna, limite]) => limpo(valores[coluna]).length > limite);
  if (longa) return [longa[0], `Texto com mais de ${longa[1]} caracteres`];
  const imagens = limpo(valores.imagens_media);
  if (imagens !== '' && !imagens.split(';').every((caminho) => CAMINHO_IMAGEM.test(caminho.trim()))) return ['imagens_media', 'Caminho de imagem inválido'];
  return null;
}

/** O primeiro erro das colunas do tipo (IMPQ-13, IMPQ-28, IMPQ-29). */
function erroDoTipo(valores: Valores): Erro | null {
  const tipo = limpo(valores.tipo) as TipoQuestao;
  const gabarito = limpo(valores.gabarito);
  const alternativas = limpo(valores.alternativas_me);
  if (tipo !== 'discursiva') {
    const deDiscursiva = COLUNAS_DISCURSIVA.find((coluna) => limpo(valores[coluna]) !== '');
    if (deDiscursiva) return [deDiscursiva, 'Coluna só de discursiva'];
  }
  if (tipo === 'certo_errado') {
    if (alternativas !== '') return ['alternativas_me', 'Certo/errado sem alternativas'];
    if (gabarito !== 'C' && gabarito !== 'E') return ['gabarito', 'Gabarito de certo/errado fora de C e E'];
    return null;
  }
  if (tipo === 'multipla_escolha') {
    const lidas = lerAlternativas(alternativas);
    if (typeof lidas === 'string') return ['alternativas_me', lidas];
    if (!lidas.some(({ letra }) => letra === gabarito)) return ['gabarito', 'Gabarito que não é uma das letras das alternativas'];
    return null;
  }
  if (gabarito !== '') return ['gabarito', 'Discursiva sem gabarito'];
  if (alternativas !== '') return ['alternativas_me', 'Discursiva sem alternativas'];
  const vazia = (['padrao_resposta', 'disciplina', 'tipo_tarefa'] as const).find((coluna) => limpo(valores[coluna]) === '');
  if (vazia) return [vazia, 'Coluna obrigatória na discursiva'];
  for (const { coluna, confere, motivo } of JSONS_DA_DISCURSIVA) {
    const lido = lerJson(limpo(valores[coluna]));
    if (lido === null) return [coluna, limpo(valores[coluna]) === '' ? motivo : 'JSON inválido'];
    const problema = textoQueOJsonbRecusa(lido.lido);
    if (problema) return [coluna, problema];
    if (!confere(lido.lido)) return [coluna, motivo];
  }
  const pontos = limpo(valores.valor_pontos);
  if (pontos !== '' && !VALOR_PONTOS.test(pontos)) return ['valor_pontos', 'Número de 0 a 999.99 com até 2 casas'];
  return null;
}

/** A linha já validada com os nomes e os tipos de `questoes` (IMPQ-05, IMPQ-06, IMPQ-27, e a célula vazia como `null`). */
function questaoDaLinha(valores: Valores): QuestaoDaImportacao {
  const tipo = limpo(valores.tipo) as TipoQuestao;
  const discursiva = tipo === 'discursiva';
  const nivel = limpo(valores.nivel);
  const alternativas = tipo === 'multipla_escolha' ? lerAlternativas(limpo(valores.alternativas_me)) : null;
  const json = (coluna: JsonDaDiscursiva['coluna']) => (discursiva ? (lerJson(limpo(valores[coluna]))?.lido ?? null) : null);
  const daDiscursiva = (coluna: string, ler = texto) => (discursiva ? ler(valores[coluna]) : null);
  const ano = limpo(valores.ano);
  const dificuldade = limpo(valores.dificuldade);
  const pontos = limpo(valores.valor_pontos);
  return {
    codigo: limpo(valores.codigo),
    banca_sigla: texto(valores.banca_sigla),
    edital_numero: texto(valores.edital_numero),
    assuntos_codigos: limpo(valores.assuntos_codigos).split(';').map((parte) => parte.trim()).filter(Boolean),
    grupo_tronco: texto(valores.grupo_tronco),
    categoria_origem: limpo(valores.categoria_origem) as CategoriaOrigem,
    ano: ano === '' ? null : Number(ano),
    fase: texto(valores.fase),
    caderno: texto(valores.caderno),
    questao_fonte: texto(valores.questao_fonte),
    numero_item: texto(valores.numero_item),
    tipo,
    texto_base: textoExato(valores.texto_base),
    referencia_texto_base: textoExato(valores.referencia_texto_base),
    comando: textoExato(valores.comando),
    enunciado: valores.enunciado ?? '',
    alternativas_me: Array.isArray(alternativas) ? alternativas : null,
    imagens_media: texto(valores.imagens_media),
    gabarito: discursiva ? null : limpo(valores.gabarito),
    comentario_legado: textoExato(valores.comentario_legado),
    comentario_cirurgico: textoExato(valores.comentario_cirurgico),
    ancoragem_obra_ou_norma: textoExato(valores.ancoragem_obra_ou_norma),
    dificuldade: dificuldade === '' ? null : Number(dificuldade),
    classificacao: limpo(valores.classificacao) as QuestaoDaImportacao['classificacao'],
    nivel: nivel === 'iniciante' || nivel === 'avancado' ? nivel : null,
    exclusiva_simulado: simOuNao(valores.exclusiva_simulado, false) ?? false,
    status_triagem: texto(valores.status_triagem),
    status_vigencia: texto(valores.status_vigencia),
    data_avaliacao_vigencia: texto(valores.data_avaliacao_vigencia),
    anulada: simOuNao(valores.anulada, false) ?? false,
    ativo: simOuNao(valores.ativo, true) ?? true,
    padrao_resposta: daDiscursiva('padrao_resposta', textoExato),
    disciplina: daDiscursiva('disciplina'),
    tipo_tarefa: daDiscursiva('tipo_tarefa'),
    idioma_resposta: discursiva ? (texto(valores.idioma_resposta) ?? IDIOMA_PADRAO) : null,
    limite_oficial: daDiscursiva('limite_oficial'),
    valor_pontos: discursiva && pontos !== '' ? Number(pontos) : null,
    nota_atualizacao_2026: daDiscursiva('nota_atualizacao_2026', textoExato),
    rubrica_analitica_nc: json('rubrica_analitica_nc'),
    avaliacao_linguistica_banca: json('avaliacao_linguistica_banca'),
    cinco_versoes_ancora: json('cinco_versoes_ancora'),
  };
}

export interface QuestoesValidadas {
  /** As linhas aceitas, na ordem do arquivo. */
  validas: QuestaoDaImportacao[];
  recusadas: LinhaRecusada[];
  /** Todos os códigos do arquivo, aceitos ou não. */
  codigosDoArquivo: Set<string>;
}

/** Valida cada linha contra o arquivo e as referências do concurso; vale o primeiro erro da linha (IMPQ-12 a IMPQ-14, IMPQ-25, IMPQ-28, IMPQ-29). */
export function validarLinhasQuestoes(linhas: readonly LinhaCsv[], referencias: ReferenciasImportacao): QuestoesValidadas {
  const validas: QuestaoDaImportacao[] = [];
  const recusadas: LinhaRecusada[] = [];
  const primeiraDoCodigo = new Map<string, number>();
  for (const { numero, valores } of linhas) {
    const codigo = limpo(valores.codigo);
    const primeira = primeiraDoCodigo.get(codigo);
    const erro: Erro | null =
      primeira === undefined ? (erroDasColunasComuns(valores, referencias) ?? erroDoTipo(valores)) : ['codigo', `Código repetido no arquivo (linha ${primeira})`];
    if (codigo !== '' && primeira === undefined) primeiraDoCodigo.set(codigo, numero);
    if (erro) recusadas.push({ linha: numero, coluna: erro[0], motivo: erro[1] });
    else validas.push(questaoDaLinha(valores));
  }
  return { validas, recusadas, codigosDoArquivo: new Set(linhas.map(({ valores }) => limpo(valores.codigo))) };
}
