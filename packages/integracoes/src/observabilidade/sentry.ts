import { redigir } from './chaves-sensiveis.js';

// Tipos mínimos do evento e do breadcrumb do Sentry: este pacote não depende do SDK.
// Web (@sentry/nextjs) e worker (@sentry/node) passam estas opções ao Sentry.init.
interface RequisicaoSentry {
  url?: string;
  data?: unknown;
  cookies?: unknown;
  query_string?: unknown;
  headers?: Record<string, string>;
}

interface EventoSentry {
  request?: RequisicaoSentry;
  user?: { ip_address?: string | null };
  extra?: Record<string, unknown>;
  contexts?: Record<string, Record<string, unknown> | undefined>;
}

interface BreadcrumbSentry {
  category?: string;
  data?: Record<string, unknown>;
}

// O referer da página do convite leva o token no caminho (ADMAUTH-46).
const CABECALHOS_PROIBIDOS = new Set(['authorization', 'cookie', 'set-cookie', 'x-forwarded-for', 'x-real-ip', 'referer']);

/** Tira a query string e o token dos links de convite e de redefinição, que vem no caminho (ADMAUTH-46). */
function limparUrl(url: string): string {
  const indice = url.search(/[?#]/);
  const semQuery = indice === -1 ? url : url.slice(0, indice);
  return semQuery.replace(/\/(admin\/convite|reset-password)\/[^/]+/, '/$1/[token]');
}

/** Tira do evento corpo, cookies, query string, cabeçalhos de credencial e IP (BASE-42). */
export function limparEventoSentry<E extends EventoSentry>(evento: E): E {
  if (evento.request) {
    const { data: _corpo, cookies: _cookies, query_string: _query, headers, url, ...resto } = evento.request;
    const cabecalhos = headers
      ? Object.fromEntries(Object.entries(headers).filter(([nome]) => !CABECALHOS_PROIBIDOS.has(nome.toLowerCase())))
      : undefined;
    evento.request = {
      ...resto,
      ...(url ? { url: limparUrl(url) } : {}),
      ...(cabecalhos ? { headers: cabecalhos } : {}),
    };
  }
  if (evento.user) {
    const { ip_address: _ip, ...usuario } = evento.user;
    evento.user = usuario;
  }
  if (evento.extra) evento.extra = redigir(evento.extra) as Record<string, unknown>;
  if (evento.contexts) evento.contexts = redigir(evento.contexts) as EventoSentry['contexts'];
  return evento;
}

/** Tira a query string das URLs e os dados de breadcrumbs HTTP que levam cabeçalhos. */
export function limparBreadcrumb<B extends BreadcrumbSentry>(breadcrumb: B): B {
  if (!breadcrumb.data) return breadcrumb;
  const http = breadcrumb.category === 'http' || breadcrumb.category === 'fetch';
  if (http && ('headers' in breadcrumb.data || 'request_headers' in breadcrumb.data)) {
    const { data: _dados, ...resto } = breadcrumb;
    return resto as B;
  }
  const dados = redigir(breadcrumb.data) as Record<string, unknown>;
  for (const chave of ['url', 'from', 'to']) {
    const valor = dados[chave];
    if (typeof valor === 'string') dados[chave] = limparUrl(valor);
  }
  return { ...breadcrumb, data: dados };
}

/** Opções do Sentry iguais em web e worker. Sem DSN, o app não chama Sentry.init (BASE-44). */
export function opcoesSentry(dsn: string) {
  return {
    dsn,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      genAI: { inputs: false, outputs: false },
    },
    tracesSampleRate: 0,
    beforeSend: limparEventoSentry,
    beforeBreadcrumb: limparBreadcrumb,
  };
}
