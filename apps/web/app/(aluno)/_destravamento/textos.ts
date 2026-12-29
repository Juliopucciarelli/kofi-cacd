import type { CodigoPassaporte } from '@kofi/contracts';

/** Uma linha da lista do cartão; `negrito` é o trecho em negrito no começo dela. */
type Linha = { negrito?: string; texto: string };

interface TextosDoCartao {
  kicker: string;
  nome: string;
  linhas: readonly Linha[];
  botao: string;
  /** Nome do passo de aceite, o título do protótipo (`openCheckoutModal`). */
  nomeAnual: string;
}

/** Textos dos cartões, copiados do protótipo caractere por caractere (captures/passaportes-cartoes.png, Q8). */
export const TEXTOS_PASSAPORTE: Readonly<Record<CodigoPassaporte, TextosDoCartao>> = {
  PASSAPORTE_INICIANTE: {
    kicker: 'Base completa + Bônus gratuitos',
    nome: 'Passaporte Iniciante',
    linhas: [
      { texto: '720 Apostilas completas (>20.000 págs. · Trilhas Iniciante e Avançada liberadas juntas)' },
      { texto: 'Banco de 16.306 Questões Comentadas' },
      { texto: 'Laboratório Diário dos 3 Idiomas (ING, ESP, FR) e Literatura com IA' },
      { texto: 'Radar de Atualidades Semanal + Apostilas em atualização contínua' },
      { texto: 'Meu Caderno e Caderno de Erros ilimitados' },
      { negrito: 'Bônus grátis:', texto: ' 360 Baralhos de Flashcards (6.480 cartões) + Ciclo anual dos 17 Simulados Iniciantes' },
    ],
    botao: 'Assinar Passaporte Iniciante →',
    nomeAnual: 'Passaporte Iniciante Anual',
  },
  PASSAPORTE_AVANCADO: {
    kicker: '1ª e 2ª Fases completas',
    nome: 'Passaporte Avançado',
    linhas: [
      { texto: 'Tudo do Passaporte Iniciante incluído' },
      { texto: 'Ciclo anual completo dos 17 Simulados Avançados (lançados de 21 em 21 dias)' },
      { texto: 'Treinamento e Banca de Discursivas de 2ª Fase com IA (447 questões oficiais 2011–2026)' },
    ],
    botao: 'Assinar Passaporte Avançado →',
    nomeAnual: 'Passaporte Avançado Anual',
  },
};

export const TITULO_MODAL = 'Passaportes Anuais (Pacotes Completos)';
export const AVISO_UPGRADE = 'O upgrade com desconto proporcional aos dias restantes chega em breve.';
export const SEM_PLANOS = 'Os planos deste concurso ainda não estão à venda.';
export const FALHA_PLANOS = 'Não foi possível carregar os planos.';

/** Textos do passo de aceite, do protótipo sem a linha da NFS-e (captures/aceite-desmarcado.png, Q8). */
export const TEXTOS_ACEITE = {
  sobretitulo: 'Assinatura segura · Pix ou Cartão (Asaas)',
  linhas: [
    'Liberação imediata de 100% do acervo na sua conta',
    'Garantia integral de reembolso em até 7 dias corridos (Art. 49 do CDC) · Licença anual definitiva a partir do 8º dia',
  ],
  ciente: ', ciente de que, a partir do 8º dia, a licença anual não tem reembolso e as parcelas do cartão contratadas continuam devidas.',
  continuar: 'Continuar explorando grátis',
  prosseguir: 'Prosseguir para pagamento →',
  emBreve: 'Pagamento disponível em breve',
} as const;
