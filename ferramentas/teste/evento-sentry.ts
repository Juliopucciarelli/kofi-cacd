// Usado pelos testes BASE-42 de web e worker: inicia o SDK de verdade, captura um erro dentro de
// uma requisição cheia de dados sensíveis e devolve o evento como ele sairia para o Sentry.

export const DSN_FALSO = 'http://chave@127.0.0.1:9/1';

export const SENSIVEIS = ['Bearer tok-secreto', 'sessao=abc-secreto', 'abc-secreto', '203.0.113.9', 'cpf=12345678900', 'senha-secreta'];

interface SdkSentry {
  getClient(): { on(gancho: 'beforeEnvelope', fn: (envelope: unknown) => void): unknown } | undefined;
  withIsolationScope<T>(fn: (escopo: { setSDKProcessingMetadata(dados: Record<string, unknown>): void; setUser(usuario: Record<string, unknown>): void }) => T): T;
  captureException(erro: unknown): string;
  flush(timeout?: number): PromiseLike<boolean>;
}

export async function eventoEnviado(sdk: SdkSentry): Promise<Record<string, unknown>> {
  const eventos: Record<string, unknown>[] = [];
  const cliente = sdk.getClient();
  if (!cliente) throw new Error('o Sentry não foi iniciado');
  cliente.on('beforeEnvelope', (envelope) => {
    const [, itens] = envelope as [unknown, [{ type: string }, Record<string, unknown>][]];
    for (const [cabecalho, carga] of itens) if (cabecalho.type === 'event') eventos.push(carga);
  });
  sdk.withIsolationScope((escopo) => {
    escopo.setSDKProcessingMetadata({
      normalizedRequest: {
        url: 'https://kofi.test/api/v1/perfil?cpf=12345678900',
        method: 'POST',
        query_string: 'cpf=12345678900',
        headers: { authorization: 'Bearer tok-secreto', cookie: 'sessao=abc-secreto', 'user-agent': 'teste' },
        cookies: { sessao: 'abc-secreto' },
        data: '{"senha":"senha-secreta"}',
      },
      ipAddress: '203.0.113.9',
    });
    escopo.setUser({ id: 'usuario-1', ip_address: '203.0.113.9' });
    sdk.captureException(new Error('falha de teste'));
  });
  await sdk.flush(2000);
  const [evento] = eventos;
  if (!evento) throw new Error('nenhum evento chegou ao envelope');
  // As linhas de código do stacktrace (ContextLines) mostram o fonte deste arquivo, que tem os
  // valores sensíveis escritos acima. Elas não são dado de requisição; saem da comparação.
  const excecao = evento.exception as { values?: { stacktrace?: unknown }[] } | undefined;
  for (const valor of excecao?.values ?? []) delete valor.stacktrace;
  return evento;
}
