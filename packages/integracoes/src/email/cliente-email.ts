import { Resend } from 'resend';
import { capturarErro } from '../observabilidade/capturador.js';

export type MensagemEmail = {
  para: string;
  assunto: string;
  html: string;
  texto: string;
  /** A mesma em todas as tentativas, para o Resend não entregar duas vezes (ADMAUTH-40, ADMAUTH-41). */
  chaveIdempotencia: string;
};

export type ClienteEmail = {
  enviar(mensagem: MensagemEmail): Promise<void>;
};

const TENTATIVAS = 3;
const TIMEOUT_MS = 10_000;
const PAUSAS_MS = [200, 400];

/** O envio falhou nas 3 tentativas. A mensagem nunca leva destinatário, assunto nem corpo (ADMAUTH-41). */
export class FalhaEnvioEmail extends Error {
  constructor(readonly motivo: string) {
    super(`envio de e-mail falhou depois de ${TENTATIVAS} tentativas: ${motivo}`);
    this.name = 'FalhaEnvioEmail';
  }
}

function esperar(ms: number): Promise<void> {
  return new Promise((resolver) => setTimeout(resolver, ms));
}

/** Cliente do Resend: até 3 tentativas com a mesma Idempotency-Key e 10 s de limite em cada. */
export function criarClienteEmail(config: { apiKey: string; remetente: string }): ClienteEmail {
  const resend = new Resend(config.apiKey);
  return {
    async enviar(mensagem) {
      let motivo = '';
      for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
        const { error } = await resend.emails.send(
          { from: config.remetente, to: mensagem.para, subject: mensagem.assunto, html: mensagem.html, text: mensagem.texto },
          { idempotencyKey: mensagem.chaveIdempotencia, signal: AbortSignal.timeout(TIMEOUT_MS) },
        );
        if (!error) return;
        motivo = `${error.name}${error.statusCode ? ` (${error.statusCode})` : ''}`;
        const pausa = PAUSAS_MS[tentativa - 1];
        if (pausa !== undefined) await esperar(pausa);
      }
      const falha = new FalhaEnvioEmail(motivo);
      capturarErro(falha, { tentativas: TENTATIVAS });
      throw falha;
    },
  };
}

let injetado: ClienteEmail | null | undefined;

/** Só os testes chamam: `null` simula o envio não configurado; `undefined` volta ao normal. */
export function definirClienteEmail(cliente: ClienteEmail | null | undefined): void {
  injetado = cliente;
}

/** O cliente de e-mail, ou `null` sem RESEND_API_KEY ou sem EMAIL_REMETENTE (ADMAUTH-42). */
export function obterClienteEmail(config: { apiKey?: string | undefined; remetente?: string | undefined }): ClienteEmail | null {
  if (injetado !== undefined) return injetado;
  if (!config.apiKey || !config.remetente) return null;
  return criarClienteEmail({ apiKey: config.apiKey, remetente: config.remetente });
}
