import type { NomeEventoProduto } from '@kofi/contracts';
import { inserirEventoProduto } from '@kofi/db';
import { capturarErro } from '@kofi/integracoes';

interface DadosEvento {
  usuarioId?: string | null;
  concursoId?: string | null;
  pontoBloqueio?: string | null;
  metadados?: Record<string, unknown>;
}

/**
 * Registra um evento de produto (BASE-45). Grava fora da transação de quem chama, porque uma
 * falha dentro dela a abortaria; a falha vai ao Sentry e nunca chega a quem chamou (BASE-46).
 */
export async function registrarEvento(nome: NomeEventoProduto, dados: DadosEvento = {}): Promise<void> {
  try {
    await inserirEventoProduto({ nome, ...dados });
  } catch (erro) {
    capturarErro(erro, { evento: nome });
  }
}
