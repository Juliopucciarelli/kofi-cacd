import { EventEmitter } from 'node:events';
import { obterPrisma } from '@kofi/db';
import { definirCapturador } from '@kofi/integracoes';
import { PgBoss } from 'pg-boss';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Fila, iniciarFila, instalarDesligamento } from './fila.ts';
import { logger } from './log.ts';
import { registrarJob } from './registrar-job.ts';

const url = () => process.env.DATABASE_URL ?? '';
const abertas: { parar: () => Promise<void> }[] = [];

afterEach(async () => {
  while (abertas.length > 0) await abertas.pop()?.parar();
  definirCapturador(() => undefined);
  vi.restoreAllMocks();
});

async function subirFila(): Promise<Fila> {
  const fila = await iniciarFila(url());
  abertas.push(fila);
  return fila;
}

async function esperarEstado(boss: PgBoss, nomeFila: string, id: string, estados: string[], limiteMs = 20_000) {
  const inicio = Date.now();
  while (Date.now() - inicio < limiteMs) {
    const job = await boss.getJobById(nomeFila, id);
    if (job && estados.includes(job.state)) return job.state;
    await new Promise((resolver) => setTimeout(resolver, 250));
  }
  throw new Error(`job ${id} não chegou a ${estados.join('/')}`);
}

describe('worker', () => {
  it('BASE-48 ao iniciar cria o schema pgboss e agenda limites.limpar às 04h de America/Sao_Paulo', async () => {
    const { boss } = await subirFila();
    const [schema] = await obterPrisma().$queryRaw<{ total: bigint }[]>`
      SELECT count(*) AS total FROM information_schema.tables WHERE table_schema = 'pgboss'`;
    expect(Number(schema?.total)).toBeGreaterThan(0);
    const agendas = await boss.getSchedules();
    expect(agendas.filter((agenda) => agenda.name === 'limites.limpar')).toEqual([
      expect.objectContaining({ name: 'limites.limpar', cron: '0 4 * * *', timezone: 'America/Sao_Paulo' }),
    ]);
  }, 60_000);

  it('BASE-47 o job limites.limpar apaga os contadores vencidos, mantém os vigentes e repetir dá o mesmo resultado', async () => {
    const { boss } = await subirFila();
    const prisma = obterPrisma();
    const agora = Date.now();
    await prisma.limites_requisicao.createMany({
      data: [
        { chave: 'job:vencido', contagem: 3, janela_inicio: new Date(agora - 120_000), janela_fim: new Date(agora - 60_000) },
        { chave: 'job:vigente', contagem: 1, janela_inicio: new Date(agora), janela_fim: new Date(agora + 60_000) },
      ],
    });
    for (let vez = 0; vez < 2; vez += 1) {
      const id = await boss.send('limites.limpar', {});
      expect(await esperarEstado(boss, 'limites.limpar', id ?? '', ['completed', 'failed'])).toBe('completed');
      expect((await prisma.limites_requisicao.findMany({ select: { chave: true } })).map((l) => l.chave)).toEqual(['job:vigente']);
    }
  }, 60_000);

  it('BASE-49 job que falha depois das retentativas vai ao Sentry e ao log com fila e id, sem os dados', async () => {
    const capturar = vi.fn();
    definirCapturador(capturar);
    const registrarErro = vi.spyOn(logger, 'error');
    const boss = new PgBoss(url());
    await boss.start();
    abertas.push({ parar: () => boss.stop({ graceful: false }) });
    const executar = vi.fn(async () => {
      throw new Error('falha do job');
    });
    await registrarJob(boss, { fila: 'teste.falha', executar, retryLimit: 1, retryDelay: 1, retryBackoff: false });
    const id = (await boss.send('teste.falha', { cpf: '12345678909' })) ?? '';
    expect(await esperarEstado(boss, 'teste.falha', id, ['failed'], 40_000)).toBe('failed');
    expect(executar).toHaveBeenCalledTimes(2);
    expect(capturar).toHaveBeenCalledTimes(1);
    expect(capturar.mock.calls[0]?.[1]).toEqual({ extra: { fila: 'teste.falha', jobId: id } });
    const falhas = registrarErro.mock.calls.filter((chamada) => JSON.stringify(chamada).includes('teste.falha'));
    expect(falhas).toEqual([[{ fila: 'teste.falha', jobId: id }, 'job falhou depois das retentativas']]);
    expect(JSON.stringify(registrarErro.mock.calls)).not.toContain('12345678909');
  }, 60_000);

  it('ARVORE-16 aoEsgotar roda uma vez, com os dados do job, só quando a última tentativa falha', async () => {
    const fila = await subirFila();
    const tentativas: number[] = [];
    const aoEsgotar = vi.fn(async () => undefined);
    await registrarJob<{ importacaoId: string }>(fila.boss, {
      fila: 'teste.esgota',
      executar: async () => {
        tentativas.push(Date.now());
        throw new Error('pacote caiu');
      },
      aoEsgotar,
      retryLimit: 1,
      retryDelay: 1,
      retryBackoff: false,
    });
    const id = (await fila.boss.send('teste.esgota', { importacaoId: 'imp-1' })) ?? '';
    expect(await esperarEstado(fila.boss, 'teste.esgota', id, ['failed'], 40_000)).toBe('failed');
    expect(tentativas).toHaveLength(2);
    expect(aoEsgotar.mock.calls).toEqual([[{ importacaoId: 'imp-1' }]]);
  }, 60_000);

  it('BASE-50 parar espera o job ativo terminar antes de fechar', async () => {
    const fila = await subirFila();
    abertas.pop();
    let terminou = false;
    let comecou: () => void = () => undefined;
    const emAndamento = new Promise<void>((resolver) => {
      comecou = resolver;
    });
    await registrarJob(fila.boss, {
      fila: 'teste.lento',
      retryLimit: 0,
      executar: async () => {
        comecou();
        await new Promise((resolver) => setTimeout(resolver, 1500));
        terminou = true;
      },
    });
    await fila.boss.send('teste.lento', {});
    await emAndamento;
    await fila.parar();
    expect(terminou).toBe(true);
  }, 60_000);

  it('BASE-50 SIGTERM para a fila e sai com código 0', async () => {
    const processo = Object.assign(new EventEmitter(), { exit: vi.fn() });
    const parar = vi.fn(async () => undefined);
    instalarDesligamento(processo, parar);
    processo.emit('SIGTERM');
    await vi.waitFor(() => expect(processo.exit).toHaveBeenCalledWith(0));
    expect(parar).toHaveBeenCalledTimes(1);
  });
});
