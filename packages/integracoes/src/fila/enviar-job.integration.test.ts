import { PgBoss } from 'pg-boss';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { enviarJob } from './enviar-job.ts';

const url = () => process.env.DATABASE_URL ?? '';
const FILA = 'teste.envio';
let boss: PgBoss;

// O worker é quem cria o schema e a fila; aqui um pg-boss completo faz esse papel.
beforeAll(async () => {
  boss = new PgBoss(url());
  await boss.start();
  await boss.createQueue(FILA);
});

afterAll(async () => {
  await boss.stop({ graceful: false });
});

describe('enviarJob', () => {
  it('ARVORE-04 põe o job com os dados na fila do worker e devolve o id dele', async () => {
    const id = await enviarJob(url(), FILA, { importacaoId: '01900000-0000-7000-8000-000000000001' });
    const job = await boss.getJobById(FILA, id);
    expect(job?.state).toBe('created');
    expect(job?.data).toEqual({ importacaoId: '01900000-0000-7000-8000-000000000001' });
  });

  it('ARVORE-04 recusa o envio para uma fila que o worker não criou', async () => {
    await expect(enviarJob(url(), 'teste.sem_fila', {})).rejects.toThrow();
  });
});
