// Dados de referência copiados da base kofi (só leitura, 2026-12-21) e parâmetros do design.md.
// O seed só insere o que falta: nada aqui sobrescreve um valor já gravado (BASE-22, BASE-23).

export const CONCURSOS = [
  {
    sigla: 'CACD',
    nome: 'CACD — Concurso de Admissão à Carreira de Diplomata (IRBr)',
    dominio: 'koficacd.com.br',
    status: 'ativo',
    peso_acerto_padrao: '1.00',
    peso_erro_padrao: '-0.25',
  },
  {
    sigla: 'TJSP_ESCREVENTE',
    nome: 'TJSP — Escrevente Técnico Judiciário',
    dominio: 'koficoncursos.com.br',
    status: 'rascunho',
    peso_acerto_padrao: '1.00',
    peso_erro_padrao: '0.00',
  },
] as const;

export const BANCAS = [
  { sigla: 'CEBRASPE', nome: 'Centro Brasileiro de Pesquisa em Avaliação e Seleção e de Promoção de Eventos (CESPE/Cebraspe)' },
  { sigla: 'IADES', nome: 'Instituto Americano de Desenvolvimento (IADES)' },
  { sigla: 'VUNESP', nome: 'Fundação para o Vestibular da Universidade Estadual Paulista (VUNESP)' },
  { sigla: 'KOFI', nome: 'Banca Editorial Kofi (Questões Inéditas Calibradas)' },
] as const;

export const EDITAL_CACD_2026 = {
  concurso: 'CACD',
  banca: 'CEBRASPE',
  numero: '2026',
  titulo: 'Edital CACD 2026 (Edital nº 1, de 28/01/2026, ret. Edital nº 2)',
  proxima_prova: true,
  ativo: true,
} as const;

type TipoProduto = 'passaporte' | 'avulso_modulo' | 'avulso_simulado_unit';

interface Preco {
  produto_codigo: string;
  tipo_produto: TipoProduto;
  nome_exibicao: string;
  preco_vista_centavos: number;
  preco_12x_fixo_centavos: number | null;
  preco_cartao_fixo_centavos: number | null;
  parcelas_max: number;
}

const modulo = (produto_codigo: string, nome_exibicao: string, vista: number, dozeVezes: number): Preco => ({
  produto_codigo,
  tipo_produto: 'avulso_modulo',
  nome_exibicao,
  preco_vista_centavos: vista,
  preco_12x_fixo_centavos: dozeVezes,
  preco_cartao_fixo_centavos: null,
  parcelas_max: 12,
});

/** Os 12 preços do CACD, como estão na kofi. Todos duram 365 dias e estão ativos. */
export const PRECOS_CACD: Preco[] = [
  { ...modulo('PASSAPORTE_INICIANTE', 'Passaporte Iniciante Anual (365 dias)', 100000, 107880), tipo_produto: 'passaporte' },
  { ...modulo('PASSAPORTE_AVANCADO', 'Passaporte Avançado Anual (365 dias)', 126000, 137880), tipo_produto: 'passaporte' },
  modulo('AVULSO_QUESTOES', 'Banco de 16.306 Questões Comentadas — 12 meses', 45000, 50280),
  modulo('AVULSO_APOSTILAS', 'Apostilas em Dupla Trilha (720 apostilas) — 12 meses', 49000, 53880),
  modulo('AVULSO_FLASHCARDS', '360 Baralhos de Flashcards FSRS (6.480 cartões) — 12 meses', 19000, 21480),
  modulo('AVULSO_DISCURSIVAS', 'Treinamento e Banca de Discursivas 2ª Fase com IA — 12 meses', 42000, 46680),
  modulo('AVULSO_ATUALIDADES', 'Radar de Atualidades & Conjuntura Diplomática Semanal — 12m', 29000, 32280),
  modulo('AVULSO_SIM_INI_CICLO', 'Pacote Anual Simulados Iniciantes (17 edições) — 12 meses', 29000, 32280),
  modulo('AVULSO_SIM_ADV_CICLO', 'Pacote Anual Simulados Avançados (17 edições) — 12 meses', 29000, 32280),
  modulo('AVULSO_IDIOMAS_4', 'Pacote Completo Laboratório IA (3 Idiomas + Literatura) — 12m', 36000, 40680),
  {
    produto_codigo: 'AVULSO_IDIOMA_1',
    tipo_produto: 'avulso_modulo',
    nome_exibicao: 'Laboratório IA — 1 Frente Individual (ING/ESP/FR/LIT) — 12m',
    preco_vista_centavos: 12000,
    preco_12x_fixo_centavos: null,
    preco_cartao_fixo_centavos: 13140,
    parcelas_max: 6,
  },
  {
    produto_codigo: 'AVULSO_SIM_UNIT',
    tipo_produto: 'avulso_simulado_unit',
    nome_exibicao: 'Simulado Inédito Avulso Unitário (1 edição)',
    preco_vista_centavos: 2500,
    preco_12x_fixo_centavos: null,
    preco_cartao_fixo_centavos: 3000,
    parcelas_max: 1,
  },
];

/** Parâmetros de configuracoes. `concurso` nulo é global. */
export const PARAMETROS: { chave: string; concurso: 'CACD' | null; valor: unknown; descricao: string }[] = [
  { chave: 'ia_teto_mensal_idiomas_pago', concurso: null, valor: 300, descricao: 'Fair-use invisível mensal em Idiomas/Literatura (RN-039)' },
  { chave: 'ia_teto_mensal_discursivas_pago', concurso: null, valor: 40, descricao: 'Fair-use invisível mensal em Discursivas 2ª Fase (RN-039)' },
  { chave: 'ia_hardcap_diario_usd_free', concurso: null, valor: 15, descricao: 'Trava de segurança diária em USD para o tier gratuito (REQ-035)' },
  { chave: 'ia_alerta_diario_usd', concurso: null, valor: 5, descricao: 'Alerta operacional diário de consumo API Gemini (REQ-035)' },
  { chave: 'simulado_min_participantes', concurso: null, valor: 30, descricao: 'Mínimo de concluintes para ativar benchmark da turma (RN-037)' },
  { chave: 'free_apostilas', concurso: null, valor: 8, descricao: 'Apostilas liberadas no plano Free' },
  { chave: 'free_questoes_mesma_banca', concurso: null, valor: 40, descricao: 'Questões da banca do concurso liberadas no plano Free' },
  { chave: 'free_questoes_inedita', concurso: null, valor: 40, descricao: 'Questões inéditas liberadas no plano Free' },
  { chave: 'free_baralhos', concurso: null, valor: 8, descricao: 'Baralhos de flashcards à escolha liberados no plano Free' },
  { chave: 'free_dossies_atualidades', concurso: null, valor: 1, descricao: 'Dossiês de atualidades liberados no plano Free' },
  { chave: 'free_rodadas_idiomas_por_frente', concurso: null, valor: 3, descricao: 'Rodadas de idiomas por frente no plano Free' },
  { chave: 'free_discursivas', concurso: null, valor: 2, descricao: 'Discursivas corrigidas no plano Free' },
  { chave: 'faixas_cortes_pct', concurso: 'CACD', valor: { A: 40, B: 60, C: 75 }, descricao: 'Cortes das faixas A, B e C em %; D é o restante (REQ-017)' },
  { chave: 'cronograma_horas_semana', concurso: null, valor: { minimo: 4, maximo: 70, sugestao: 20 }, descricao: 'Horas semanais aceitas no cronograma' },
  { chave: 'cronograma_recalculos_por_hora', concurso: null, valor: 20, descricao: 'Recálculos de cronograma por hora, por aluno' },
  { chave: 'avisos_vigencia_dias', concurso: null, valor: [30, 7], descricao: 'Dias antes do fim da vigência em que o aluno é avisado' },
  { chave: 'limite_login_por_minuto', concurso: null, valor: 10, descricao: 'Tentativas de login por minuto por IP' },
  { chave: 'limite_requisicoes_por_minuto', concurso: null, valor: 120, descricao: 'Requisições de API por minuto por usuário' },
];

/** Os 10 feriados nacionais de 2027 (Q5). */
export const FERIADOS_2027 = [
  { data: '2027-01-01', nome: 'Confraternização Universal' },
  { data: '2027-03-26', nome: 'Paixão de Cristo' },
  { data: '2027-04-21', nome: 'Tiradentes' },
  { data: '2027-05-01', nome: 'Dia do Trabalho' },
  { data: '2027-09-07', nome: 'Independência do Brasil' },
  { data: '2027-10-12', nome: 'Nossa Senhora Aparecida' },
  { data: '2027-11-02', nome: 'Finados' },
  { data: '2027-11-15', nome: 'Proclamação da República' },
  { data: '2027-11-20', nome: 'Dia Nacional de Zumbi e da Consciência Negra' },
  { data: '2027-12-25', nome: 'Natal' },
] as const;
