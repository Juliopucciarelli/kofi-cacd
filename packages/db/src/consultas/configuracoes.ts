import { type ChaveConfiguracao, ESQUEMAS_CONFIGURACAO, type ValorConfiguracao } from '@kofi/contracts';
import { obterPrisma } from '../cliente.js';

const VALIDADE_CACHE_MS = 60_000;
const cache = new Map<string, { valor: unknown; expiraEm: number }>();

/**
 * Lê um parâmetro de `configuracoes`: a linha do concurso, se houver, senão a global (BASE-19).
 * Sem nenhuma das duas, lança erro com a chave, sem valor padrão (BASE-20). O valor é validado
 * pelo schema da chave e guardado em memória por 60 s.
 */
export async function lerConfiguracao<C extends ChaveConfiguracao>(
  chave: C,
  concursoId?: string,
): Promise<ValorConfiguracao<C>> {
  const chaveCache = `${chave}|${concursoId ?? ''}`;
  const emCache = cache.get(chaveCache);
  if (emCache && emCache.expiraEm > Date.now()) return emCache.valor as ValorConfiguracao<C>;

  const linha = await obterPrisma().configuracoes.findFirst({
    where: { chave, OR: concursoId ? [{ concurso_id: concursoId }, { concurso_id: null }] : [{ concurso_id: null }] },
    orderBy: { concurso_id: { sort: 'asc', nulls: 'last' } },
    select: { valor_json: true },
  });
  if (!linha) throw new Error(`Configuração "${chave}" não encontrada`);

  const resultado = ESQUEMAS_CONFIGURACAO[chave].safeParse(linha.valor_json);
  if (!resultado.success) throw new Error(`Configuração "${chave}" com valor inválido`);
  cache.set(chaveCache, { valor: resultado.data, expiraEm: Date.now() + VALIDADE_CACHE_MS });
  return resultado.data as ValorConfiguracao<C>;
}
