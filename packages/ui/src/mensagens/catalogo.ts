import { CODIGOS_ERRO, type CodigoErro } from '@kofi/core';

export type Mensagem = { tipo: 'sucesso' | 'informacao' | 'aviso' | 'erro'; titulo?: string; texto: string };

/** Chaves que um erro pode ter no cliente: os códigos da API e as duas falhas do próprio cliente. */
export type ChaveErroCliente = CodigoErro | 'falha_rede' | 'erro_inesperado';

/** Faltar a chave de um código de CODIGOS_ERRO quebra o typecheck (CASCA-32). */
export type CatalogoMensagens = Record<ChaveErroCliente, Mensagem> & Record<string, Mensagem>;

// O texto de cada erro da API é escrito uma vez, em CODIGOS_ERRO.
const daApi = (codigo: CodigoErro): Mensagem => ({ tipo: 'erro', texto: CODIGOS_ERRO[codigo].mensagem });

/** Todos os textos de feedback da interface, por chave (front-feedback.md §4). */
export const MENSAGENS = {
  nao_autenticado: daApi('nao_autenticado'),
  sem_permissao: daApi('sem_permissao'),
  sem_acesso: daApi('sem_acesso'),
  entrada_invalida: daApi('entrada_invalida'),
  limite_excedido: daApi('limite_excedido'),
  erro_interno: daApi('erro_interno'),
  credenciais_invalidas: daApi('credenciais_invalidas'),
  acesso_bloqueado: daApi('acesso_bloqueado'),
  conta_desativada: daApi('conta_desativada'),
  email_ja_cadastrado: daApi('email_ja_cadastrado'),
  email_nao_configurado: daApi('email_nao_configurado'),
  falha_envio_email: daApi('falha_envio_email'),
  convite_invalido: daApi('convite_invalido'),
  link_invalido: daApi('link_invalido'),
  ultimo_admin_ativo: daApi('ultimo_admin_ativo'),
  nao_encontrado: daApi('nao_encontrado'),
  sessao_outro_dispositivo: daApi('sessao_outro_dispositivo'),
  importacao_em_andamento: daApi('importacao_em_andamento'),
  importacao_apostilas_em_andamento: daApi('importacao_apostilas_em_andamento'),
  apostila_ja_existe: daApi('apostila_ja_existe'),
  apostila_sem_titulo: daApi('apostila_sem_titulo'),
  apostila_fora_utf8: daApi('apostila_fora_utf8'),
  apostila_caractere_nulo: daApi('apostila_caractere_nulo'),
  apostila_ja_lida: daApi('apostila_ja_lida'),
  concurso_ja_escolhido: daApi('concurso_ja_escolhido'),
  falha_rede: { tipo: 'erro', titulo: 'Sem conexão', texto: 'Verifique sua internet e tente novamente.' },
  erro_inesperado: { tipo: 'erro', texto: 'Algo deu errado. Tente novamente.' },
} as const satisfies CatalogoMensagens;

export type ChaveMensagem = keyof typeof MENSAGENS;

/** Textos de sucesso, no mesmo arquivo único; `MENSAGENS` guarda só os erros (CASCA-32). */
export const SUCESSOS = {
  // `{email}` é preenchido por useFeedback com `valores` (ADMAUTH-17).
  convite_enviado: { tipo: 'sucesso', texto: 'Convite enviado para {email}.' },
  // A mesma resposta exista ou não o e-mail (ADMAUTH-24).
  pedido_redefinicao_enviado: { tipo: 'sucesso', texto: 'Se este e-mail for de um administrador, enviamos um link para redefinir a senha.' },
  senha_redefinida: { tipo: 'sucesso', texto: 'Senha redefinida. Entre com a nova senha.' },
  // `{nome}` é o nome do admin alterado (ADMAUTH-31, ADMAUTH-32).
  admin_desativado: { tipo: 'sucesso', texto: 'Conta de {nome} desativada.' },
  admin_reativado: { tipo: 'sucesso', texto: 'Conta de {nome} reativada.' },
  // `{codigo}` é o código da apostila (CONTEUDO-18, CONTEUDO-19).
  apostila_criada: { tipo: 'sucesso', texto: 'Apostila {codigo} criada.' },
  apostila_salva: { tipo: 'sucesso', texto: 'Apostila {codigo} salva.' },
  apostila_excluida: { tipo: 'sucesso', texto: 'Apostila {codigo} excluída.' },
  // Preços e desconto do Pix do concurso (PLANOS-04, PLANOS-05).
  precos_salvos: { tipo: 'sucesso', texto: 'Preços salvos.' },
} as const satisfies Record<string, Mensagem>;

export type ChaveSucesso = keyof typeof SUCESSOS;

/** O motivo de cada item recusado numa ação em massa, pelo código do contrato (ARVORE-37, ARVORE-50, ARVORE-51, ARVORE-54). */
export const MOTIVOS_RECUSA_EM_MASSA = {
  nao_encontrado: 'Não encontrado.',
  tem_filhos: 'Tem itens abaixo.',
  tem_questoes_ou_apostilas: 'Tem questões ou apostilas.',
  tem_dados: 'Tem dados ligados.',
  ja_lida: 'Já lida por alunos.',
  colide_no_destino: 'Já existe apostila desta trilha no subtópico.',
} as const;

/** Por que o login Google voltou para `/` com `?error=` (req-001, AUTH-06 a AUTH-09); a chave vem de `chaveDoAvisoDeEntrada`. */
export const AVISOS_DE_ENTRADA = {
  login_email_nao_verificado: { tipo: 'aviso', texto: 'Seu e-mail ainda não foi verificado no Google. Verifique-o e tente de novo.' },
  login_conta_desativada: { tipo: 'aviso', texto: 'Sua conta está desativada. Fale com koficacd@gmail.com.' },
  login_falhou: { tipo: 'aviso', texto: 'Não foi possível entrar com esta conta Google. Tente novamente ou use outra conta.' },
} as const satisfies Record<string, Mensagem>;

export function ehChaveMensagem(valor: string): valor is ChaveMensagem {
  return Object.hasOwn(MENSAGENS, valor);
}
