import * as Sentry from '@sentry/node';
import { afterAll, expect, it } from 'vitest';
import { DSN_FALSO, SENSIVEIS, eventoEnviado } from '../../../ferramentas/teste/evento-sentry.ts';
import { iniciarWorker } from './iniciar.ts';
import { ambienteDeTeste } from '../teste/ambiente-de-teste.ts';

afterAll(async () => {
  await Sentry.close(1000);
});

it('BASE-42 o worker envia o evento sem corpo, cookies, authorization, IP e query string', async () => {
  iniciarWorker({ ...ambienteDeTeste, SENTRY_DSN: DSN_FALSO });
  const evento = await eventoEnviado(Sentry);
  const json = JSON.stringify(evento);
  for (const sensivel of SENSIVEIS) expect(json).not.toContain(sensivel);
  expect(evento).toMatchObject({ exception: { values: [{ value: 'falha de teste' }] } });
});
