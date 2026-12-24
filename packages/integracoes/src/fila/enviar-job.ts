import { PgBoss } from 'pg-boss';

let cliente: { url: string; pronto: Promise<PgBoss> } | null = null;

/**
 * pg-boss só de envio, um por processo: não cria nem migra o schema, não agenda e não supervisiona
 * filas, que são do worker. Iniciado na primeira chamada.
 */
function clienteDeEnvio(databaseUrl: string): Promise<PgBoss> {
  if (cliente?.url === databaseUrl) return cliente.pronto;
  const boss = new PgBoss({ connectionString: databaseUrl, supervise: false, schedule: false, migrate: false, createSchema: false, max: 2 });
  const pronto = boss.start().then(() => boss);
  // Uma partida que falhou não fica guardada: a próxima chamada tenta de novo.
  pronto.catch(() => {
    if (cliente?.pronto === pronto) cliente = null;
  });
  cliente = { url: databaseUrl, pronto };
  return pronto;
}

/** Põe um job na fila do worker e devolve o id dele. A fila tem que existir: o worker a cria ao subir. */
export async function enviarJob(databaseUrl: string, fila: string, dados: object): Promise<string> {
  const boss = await clienteDeEnvio(databaseUrl);
  const id = await boss.send(fila, dados);
  if (!id) throw new Error(`o pg-boss não aceitou o job na fila ${fila}`);
  return id;
}
