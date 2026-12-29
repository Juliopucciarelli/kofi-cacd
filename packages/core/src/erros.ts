/** Lista fechada de erros de domínio: código → status HTTP e mensagem para o usuário (Q9). */
export const CODIGOS_ERRO = {
  nao_autenticado: { status: 401, mensagem: 'Entre na sua conta para continuar.' },
  sem_permissao: { status: 403, mensagem: 'Você não tem acesso a esta área.' },
  // Recusa de conteúdo pelo plano ou pela cota Free; os detalhes levam motivo e ponto (ACESSO-38).
  sem_acesso: { status: 403, mensagem: 'Este conteúdo não está liberado no seu plano.' },
  entrada_invalida: { status: 400, mensagem: 'Confira os dados enviados e tente novamente.' },
  limite_excedido: { status: 429, mensagem: 'Muitas tentativas. Aguarde um instante e tente novamente.' },
  erro_interno: { status: 500, mensagem: 'Algo deu errado do nosso lado. Tente novamente em instantes.' },
  // Login do Admin: não diz se o e-mail existe nem se a senha errou (ADMAUTH-03).
  credenciais_invalidas: { status: 401, mensagem: 'E-mail ou senha incorretos.' },
  // 423, não 429: o bloqueio é da conta, não do IP (ADMAUTH-04, ADMAUTH-05).
  acesso_bloqueado: { status: 423, mensagem: 'Acesso bloqueado após 5 tentativas erradas. Tente de novo em 15 minutos.' },
  conta_desativada: { status: 403, mensagem: 'Sua conta de administrador está desativada. Fale com outro administrador.' },
  // Convite de admin (ADMAUTH-22, ADMAUTH-42, ADMAUTH-49).
  email_ja_cadastrado: { status: 409, mensagem: 'Este e-mail já tem uma conta no Kofi.' },
  email_nao_configurado: { status: 503, mensagem: 'O envio de e-mails não está configurado.' },
  falha_envio_email: { status: 502, mensagem: 'Não foi possível enviar o convite. Tente de novo em instantes.' },
  convite_invalido: { status: 410, mensagem: 'Este convite não vale mais. Peça um novo convite a um administrador.' },
  link_invalido: { status: 410, mensagem: 'Este link não vale mais. Peça um novo na tela de login.' },
  // Gestão de admins (ADMAUTH-33, ADMAUTH-34).
  ultimo_admin_ativo: { status: 409, mensagem: 'Não é possível desativar o último administrador ativo.' },
  nao_encontrado: { status: 404, mensagem: 'Não encontramos o que você procurou.' },
  // Uma importação do Raio X por concurso de cada vez (ARVORE-27).
  importacao_em_andamento: { status: 409, mensagem: 'Já existe uma importação em andamento para este concurso' },
  // Uma importação de apostilas por concurso de cada vez (CONTEUDO-14).
  importacao_apostilas_em_andamento: { status: 409, mensagem: 'Já existe uma importação de apostilas em andamento neste concurso.' },
  // Criação e edição de apostila pelo Admin; as recusas do Markdown são as da importação (CONTEUDO-18, CONTEUDO-19).
  apostila_ja_existe: { status: 409, mensagem: 'Já existe apostila deste subtópico nesta trilha.' },
  apostila_sem_titulo: { status: 400, mensagem: 'Sem título (# ) na primeira linha' },
  apostila_fora_utf8: { status: 400, mensagem: 'Arquivo fora do UTF-8' },
  apostila_caractere_nulo: { status: 400, mensagem: 'Caractere nulo no texto' },
  // Exclusão de apostila que algum aluno já leu (CONTEUDO-20, Q8).
  apostila_ja_lida: { status: 409, mensagem: 'Apostila já lida por alunos. Arquive em vez de excluir.' },
  // Sessão encerrada pelo limite de 2 sessões do aluno; texto literal da PRD (REQ-001, AUTH-14).
  sessao_outro_dispositivo: { status: 401, mensagem: 'Sua conta foi acessada em outro dispositivo' },
  // O concurso do aluno é escolhido uma vez, sem troca nesta onda (CHECKOUT-06, AD-021).
  concurso_ja_escolhido: { status: 409, mensagem: 'Você já escolheu seu concurso.' },
} as const;

export type CodigoErro = keyof typeof CODIGOS_ERRO;

/** Erro esperado de uma regra. Só aceita códigos de CODIGOS_ERRO (BASE-40). */
export class ErroDominio extends Error {
  readonly codigo: CodigoErro;
  readonly detalhes: Record<string, unknown> | undefined;

  constructor(codigo: CodigoErro, detalhes?: Record<string, unknown>) {
    super(CODIGOS_ERRO[codigo].mensagem);
    this.name = 'ErroDominio';
    this.codigo = codigo;
    this.detalhes = detalhes;
  }

  get status(): number {
    return CODIGOS_ERRO[this.codigo].status;
  }
}
