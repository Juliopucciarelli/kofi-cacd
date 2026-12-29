export { obterPrisma, encerrarPrisma } from './cliente.js';
export { verificarBanco } from './consultas/saude.js';
export { type ChavesDadosFiscais, type DadosFiscais, gravarDadosFiscais, lerDadosFiscais } from './consultas/usuarios.js';
export { lerConfiguracao } from './consultas/configuracoes.js';
export {
  apagarSessao,
  buscarUsuarioParaLogin,
  registrarAtividadeAdmin,
  registrarFalhaLogin,
  registrarLoginOk,
  registrarSenhaRedefinida,
  type UsuarioParaLogin,
} from './consultas/login-admin.js';
export {
  aceitarConviteSePendente,
  type AdminDaLista,
  apagarConvite,
  buscarAdmin,
  buscarConvitePendente,
  comLockDosAdmins,
  confirmarConviteEnviado,
  contarAdminsAtivosExceto,
  type ConviteInserido,
  type ConvitePendente,
  criarAdmin,
  desativarAdminNaTx,
  existeAdmin,
  existeUsuarioComEmail,
  inserirConvite,
  listarAdminsEConvitesPendentes,
  reativarAdminNaTx,
  type TransacaoAdmins,
} from './consultas/admins.js';
export { type LinhaAuditoria, listarAuditoria, registrarAuditoria } from './consultas/auditoria.js';
export { atualizarAtlas, contarRaioX, excluirAssuntos, listarArvore, listarAssuntosDoConcurso, listarConcursos, REFERENCIAS_DE_ASSUNTO } from './consultas/raiox.js';
export {
  buscarApostila,
  criarApostila,
  editarApostila,
  excluirApostila,
  excluirApostilas,
  gravarImportacaoApostilas,
  lerReferenciasApostilas,
  listarApostilas,
  listarApostilasParaComparar,
  moverApostilas,
  type Frente,
  listarFrentes,
  buscarSubtopicos,
} from './consultas/conteudos.js';
export {
  contarQuestoesPorTipo,
  excluirQuestoes,
  moverQuestoes,
  gravarImportacaoQuestoes,
  lerReferenciasImportacao,
  listarQuestoes,
  listarQuestoesDoConcurso,
  REFERENCIAS_DE_QUESTAO,
} from './consultas/questoes.js';
export {
  criarImportacao,
  gravarImportacaoRaioX,
  iniciarProcessamento,
  lerImportacao,
  marcarImportacaoFalhou,
  registrarAvancoImportacao,
  type ResumoImportacao,
  ultimaImportacao,
} from './consultas/importacoes.js';
export { semear } from './seed/semear.js';
export { lerPassaportesAVenda, lerPrecos, salvarPrecos } from './consultas/planos.js';
export { gravarConcursoEscolhido, lerConcursoEscolhido, listarConcursosAtivos } from './consultas/concurso-do-aluno.js';
export { type EventoProduto, inserirEventoProduto } from './consultas/eventos.js';
export { type DecisaoLimite, consumirLimite, limparLimitesVencidos } from './consultas/limites.js';
export {
  aplicarLimiteSessoesAluno,
  buscarAtivoDoUsuario,
  emailDeOutroUsuario,
  sessaoRevogadaPorLimite,
} from './consultas/sessoes-aluno.js';
export {
  type LicencasAtivas,
  type TransacaoCota,
  apagarReserva,
  comLocksDasCotas,
  confirmarReserva,
  gravarConsumo,
  lerConsumo,
  listarLicencasAtivas,
} from './consultas/acesso.js';
