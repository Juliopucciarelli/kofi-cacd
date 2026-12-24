// Raiz do core: roda no navegador. A cifra sai só por @kofi/core/cripto (usa node:crypto).
export { CODIGOS_ERRO, type CodigoErro, ErroDominio } from './erros.js';
export { gerarId } from './ids/gerar-id.js';
export { chaveDoAvisoDeEntrada, nomePadraoDoEmail } from './auth/login-aluno.js';
export { type AcaoAuditoria, rotuloDaAcao } from './auditoria/acoes.js';
export {
  type ConsumoDaCota,
  type DecisaoAcesso,
  type DecisaoFinal,
  type EntradaAcesso,
  podeAcessar,
} from './acesso/pode-acessar.js';
export {
  BLOQUEIO_ADMIN_SEG,
  CONVITE_ADMIN_VALIDADE_SEG,
  INATIVIDADE_ADMIN_SEG,
  LINHAS_POR_PAGINA_AUDITORIA,
  LIMITE_ARQUIVO_IMPORTACAO_BYTES,
  REDEFINICAO_SENHA_VALIDADE_SEG,
  RESERVA_IA_SEG,
  TENTATIVAS_ANTES_DO_BLOQUEIO,
  TERMOS_VERSAO_ATUAL,
  SESSAO_ALUNO_VALIDADE_SEG,
  MAX_SESSOES_ALUNO,
} from './constantes.js';
export { formatarDataHora } from './formatacao/data-hora.js';
export { FAIXAS, type Faixa, ROTULOS_FAIXA } from './arvore/faixas.js';
export { COLUNAS_OBRIGATORIAS_ARVORE, type LeituraCsv, type LinhaCsv, lerCsvArvore } from './arvore/ler-csv.js';
export { type AnaliseArvore, analisarCsvArvore } from './arvore/analisar-csv.js';
export type { AssuntoDaArvore, LinhaRecusada } from './arvore/validar-linhas.js';
export { FILA_IMPORTAR_ASSUNTOS, pacotesDaImportacao } from './arvore/pacotes.js';
export {
  limiteDaCota,
  type ChaveCota,
  type LicencasDoAluno,
  type MotivoRecusa,
  RECURSOS_ABERTOS,
  type Recurso,
} from './acesso/recursos.js';
