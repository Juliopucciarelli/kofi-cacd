import * as Sentry from '@sentry/nextjs';
import { afterAll, expect, it } from 'vitest';
import { DSN_FALSO, SENSIVEIS, eventoEnviado } from '../../../ferramentas/teste/evento-sentry.ts';
import { ambienteWebDeTeste } from '../teste/ambiente-de-teste.ts';
import { iniciarObservabilidade } from './observabilidade.ts';

afterAll(async () => {
  await Sentry.close(1000);
});

it('BASE-42 o web envia o evento sem corpo, cookies, authorization, IP e query string', async () => {
  iniciarObservabilidade({ ...ambienteWebDeTeste, SENTRY_DSN: DSN_FALSO });
  const enviado = JSON.stringify(await eventoEnviado(Sentry));
  expect(enviado).toContain('falha de teste');
  for (const valor of SENSIVEIS) expect(enviado, valor).not.toContain(valor);
});
