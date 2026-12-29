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
  APOSTILAS_POR_PAGINA,
  QUESTOES_POR_PAGINA,
  SUGESTOES_DE_SUBTOPICO,
  LIMITE_ARQUIVO_IMPORTACAO_BYTES,
  REDEFINICAO_SENHA_VALIDADE_SEG,
  RESERVA_IA_SEG,
  TENTATIVAS_ANTES_DO_BLOQUEIO,
  TERMOS_VERSAO_ATUAL,
  SESSAO_ALUNO_VALIDADE_SEG,
  MAX_SESSOES_ALUNO,
} from './constantes.js';
export { formatarDataHora } from './formatacao/data-hora.js';
export { formatarMoeda } from './formatacao/moeda.js';
export { calcularPrecoPix } from './planos/preco-pix.js';
export { montarOferta, mostrarUpgrade, type Oferta, type Passaporte, passaporteAtivo } from './planos/oferta.js';
export { textoDoPrecoEmLinha, textoDoPrecoNoCartao } from './planos/texto-preco.js';
export { FAIXAS, type Faixa, ROTULOS_FAIXA } from './raiox/faixas.js';
export type { Leitura, LeituraCsv, LinhaCsv } from './importacao/ler-csv.js';
export { lerConteudoGuardado, lerEnvioApostilas } from './conteudos/envio.js';
export { type AnaliseApostilas, type ApostilaDaImportacao, type ArquivoRecusado, analisarApostilas, codigoDaApostila, validarApostilas } from './conteudos/apostilas.js';
export { FILA_IMPORTAR_APOSTILAS, pacotesDeApostilas } from './conteudos/pacotes.js';
export { CODIGO_DA_RECUSA, lerApostila, recusaDoTexto } from './conteudos/ler-apostila.js';
export { COLUNAS_OBRIGATORIAS_RAIOX, lerCsvRaioX } from './raiox/ler-csv.js';
export { lerCsvQuestoes } from './questoes/ler-csv.js';
export { type AnaliseQuestoes, analisarCsvQuestoes } from './questoes/analisar-csv.js';
export type { QuestaoDaImportacao, ReferenciasImportacao } from './questoes/validar-linhas.js';
export { FILA_IMPORTAR_QUESTOES, pacotesDeQuestoes } from './questoes/pacotes.js';
export { type AnaliseRaioX, analisarCsvRaioX } from './raiox/analisar-csv.js';
export type { LinhaRecusada } from './importacao/linha-recusada.js';
export type { AssuntoDoRaioX } from './raiox/validar-linhas.js';
export { FILA_IMPORTAR_RAIOX, pacotesDaImportacao } from './raiox/pacotes.js';
export {
  limiteDaCota,
  type ChaveCota,
  type LicencasDoAluno,
  type MotivoRecusa,
  RECURSOS_ABERTOS,
  type Recurso,
} from './acesso/recursos.js';
