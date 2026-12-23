import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { definirCapturador } from '../observabilidade/capturador.ts';
import { criarClienteEmail, definirClienteEmail, FalhaEnvioEmail, obterClienteEmail } from './cliente-email.ts';

// Nenhum teste chama o Resend de verdade (Q11): o fetch global é trocado por um falso.
type Chamada = { url: string; metodo: string; cabecalhos: Headers; corpo: Record<string, unknown> };

let chamadas: Chamada[];
let respostas: Array<() => Response>;

function falharRede(): Response {
  throw new TypeError('fetch failed');
}

function erroDoResend(): Response {
  return new Response(JSON.stringify({ name: 'internal_server_error', statusCode: 500, message: 'x' }), { status: 500 });
}

function aceito(): Response {
  return new Response(JSON.stringify({ id: 'email-1' }), { status: 200 });
}

const mensagem = {
  para: 'convidado@kofi.test',
  assunto: 'Convite para o Admin do Kofi CACD',
  html: '<p>CORPO-SECRETO https://kofi.test/admin/convite/TOKEN-SECRETO</p>',
  texto: 'CORPO-SECRETO https://kofi.test/admin/convite/TOKEN-SECRETO',
  chaveIdempotencia: 'convite-0001',
};

beforeEach(() => {
  chamadas = [];
  respostas = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    chamadas.push({
      url,
      metodo: String(init.method),
      cabecalhos: new Headers(init.headers),
      corpo: JSON.parse(String(init.body)) as Record<string, unknown>,
    });
    const proxima = respostas.shift() ?? aceito;
    return proxima();
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  definirCapturador(() => undefined);
  definirClienteEmail(undefined);
});

describe('cliente de e-mail', () => {
  it('ADMAUTH-40 chama o Resend com remetente, destinatário, assunto, HTML, texto e a Idempotency-Key da mensagem', async () => {
    const cliente = criarClienteEmail({ apiKey: 're_teste', remetente: 'Kofi CACD <nao-responda@kofi.test>' });
    await cliente.enviar(mensagem);
    expect(chamadas).toHaveLength(1);
    const [chamada] = chamadas;
    expect(chamada?.url).toBe('https://api.resend.com/emails');
    expect(chamada?.metodo).toBe('POST');
    expect(chamada?.cabecalhos.get('Idempotency-Key')).toBe('convite-0001');
    expect(chamada?.cabecalhos.get('Authorization')).toBe('Bearer re_teste');
    expect(chamada?.corpo).toMatchObject({
      from: 'Kofi CACD <nao-responda@kofi.test>',
      to: 'convidado@kofi.test',
      subject: 'Convite para o Admin do Kofi CACD',
      html: mensagem.html,
      text: mensagem.texto,
    });
  });

  it('ADMAUTH-41 repete com a mesma Idempotency-Key depois de erro do Resend e de falha de rede', async () => {
    respostas = [erroDoResend, falharRede, aceito];
    const cliente = criarClienteEmail({ apiKey: 're_teste', remetente: 'Kofi <a@kofi.test>' });
    await cliente.enviar(mensagem);
    expect(chamadas).toHaveLength(3);
    expect(chamadas.map((chamada) => chamada.cabecalhos.get('Idempotency-Key'))).toEqual(['convite-0001', 'convite-0001', 'convite-0001']);
  });

  it('ADMAUTH-41 depois de 3 falhas devolve a falha e a manda ao Sentry sem o corpo do e-mail', async () => {
    respostas = [erroDoResend, falharRede, erroDoResend, aceito];
    const capturados: Array<{ erro: unknown; contexto: unknown }> = [];
    definirCapturador((erro, contexto) => capturados.push({ erro, contexto }));
    const cliente = criarClienteEmail({ apiKey: 're_teste', remetente: 'Kofi <a@kofi.test>' });

    const falha = await cliente.enviar(mensagem).catch((erro: unknown) => erro);

    expect(falha).toBeInstanceOf(FalhaEnvioEmail);
    expect(chamadas).toHaveLength(3);
    expect(capturados).toHaveLength(1);
    const enviado = JSON.stringify({ mensagem: (capturados[0]?.erro as Error).message, contexto: capturados[0]?.contexto });
    for (const trecho of ['CORPO-SECRETO', 'TOKEN-SECRETO', 'convidado@kofi.test', 'Convite para o Admin']) {
      expect(enviado).not.toContain(trecho);
    }
  });
});

describe('obterClienteEmail', () => {
  it('ADMAUTH-42 devolve null sem RESEND_API_KEY ou sem EMAIL_REMETENTE', () => {
    expect(obterClienteEmail({ apiKey: undefined, remetente: 'Kofi <a@kofi.test>' })).toBeNull();
    expect(obterClienteEmail({ apiKey: 're_teste', remetente: undefined })).toBeNull();
    expect(obterClienteEmail({ apiKey: 're_teste', remetente: 'Kofi <a@kofi.test>' })).not.toBeNull();
  });
});
