import { type Bindings, type ChildLoggerOptions, type DestinationStream, type Logger, pino } from 'pino';
import { CHAVES_SENSIVEIS, REDIGIDO, redigir } from './chaves-sensiveis.js';

export type { Logger };

// O pino não passa os vínculos de logger.child pelo formatters.bindings; eles são redigidos aqui.
function redigirFilhos(logger: Logger): Logger {
  const criarFilho = logger.child.bind(logger);
  logger.child = ((vinculos: Bindings, opcoes?: ChildLoggerOptions) =>
    redigirFilhos(criarFilho(redigir(vinculos) as Bindings, opcoes) as unknown as Logger)) as unknown as Logger['child'];
  return logger;
}

/**
 * O único logger de web e worker: JSON do pino, com as chaves sensíveis trocadas por
 * [REDACTED] em qualquer profundidade (BASE-41). O `redact` do pino cobre os dois primeiros
 * níveis; o formatador cobre o resto, porque o pino não redige de forma recursiva.
 */
export function criarLogger(nome: string, destino?: DestinationStream): Logger {
  const opcoes = {
    name: nome,
    level: 'info',
    redact: { paths: CHAVES_SENSIVEIS.flatMap((chave) => [chave, `*.${chave}`]), censor: REDIGIDO },
    formatters: {
      log: (objeto: Record<string, unknown>) => redigir(objeto) as Record<string, unknown>,
    },
  };
  return redigirFilhos(destino ? pino(opcoes, destino) : pino(opcoes));
}
