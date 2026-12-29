/** Testes de Nível que o Free faz em cada frente de Idiomas e Literatura: a PRD fixa "Teste + 3" (ACESSO-29). */
export const TESTES_NIVEL_FREE_POR_FRENTE = 1;

/** Quanto tempo a reserva da cota Free segura a vaga durante a chamada de IA, em segundos (ACESSO-31). */
export const RESERVA_IA_SEG = 120;

/** Senhas erradas seguidas que bloqueiam o login de um admin (REQ-015, ADMAUTH-04). */
export const TENTATIVAS_ANTES_DO_BLOQUEIO = 5;

/** Duração do bloqueio do login do admin, em segundos: 15 minutos (REQ-015, ADMAUTH-04). */
export const BLOQUEIO_ADMIN_SEG = 900;

/** Sessão de admin parada por mais que isto expira, em segundos: 8 horas (REQ-015, ADMAUTH-10). */
export const INATIVIDADE_ADMIN_SEG = 28_800;

/** Validade do convite de admin, em segundos: 48 horas (REQ-015, ADMAUTH-17). */
export const CONVITE_ADMIN_VALIDADE_SEG = 172_800;

/** Validade do link de redefinição de senha, em segundos: 1 hora (REQ-015 Q2, ADMAUTH-25). */
export const REDEFINICAO_SENHA_VALIDADE_SEG = 3600;

/** Versão dos Termos de Uso que o cadastro do aluno grava como aceita: a v1.1 dos textos jurídicos (AUTH-03). */
export const TERMOS_VERSAO_ATUAL = '1.1';

/**
 * Validade da sessão, em segundos: 30 dias desde o login, sem renovação pelo uso (AUTH-12). Vale para
 * toda sessão; a do admin ainda expira antes, com 8 h parada (INATIVIDADE_ADMIN_SEG).
 */
export const SESSAO_ALUNO_VALIDADE_SEG = 2_592_000;

/** Sessões válidas ao mesmo tempo por aluno; a 3ª encerra a mais antiga (NFR-017, AUTH-14). Admin não tem limite. */
export const MAX_SESSOES_ALUNO = 2;

/** Linhas por página na tela da auditoria (REQ-015 Q12, ADMAUTH-43). */
export const LINHAS_POR_PAGINA_AUDITORIA = 50;

/** Apostilas por página na lista do Admin (PRD: 50 por página; CONTEUDO-16). */
export const APOSTILAS_POR_PAGINA = 50;

/** Questões por página na lista do Admin (req-017b Q11, ARVORE-40). */
export const QUESTOES_POR_PAGINA = 50;

/** Sugestões por busca na autossugestão do subtópico da "Nova apostila" (req-019d Q2, ADMIMP-11). */
export const SUGESTOES_DE_SUBTOPICO = 20;

/** Tamanho máximo do CSV de importação, em bytes: 25 MB (req-017a Q10, ARVORE-15). */
export const LIMITE_ARQUIVO_IMPORTACAO_BYTES = 25 * 1024 * 1024;

/** Linhas de dados que o CSV de questões pode ter: 20.000 (REQ-018, IMPQ-15). */
export const LIMITE_LINHAS_IMPORTACAO_QUESTOES = 20_000;
