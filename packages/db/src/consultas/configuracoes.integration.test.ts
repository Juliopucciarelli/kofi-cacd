import { describe, expect, it } from 'vitest';
import { obterPrisma } from '../cliente.ts';
import { lerConfiguracao } from './configuracoes.ts';

async function criarConcurso(sigla: string): Promise<string> {
  return (await obterPrisma().concursos.create({ data: { sigla, nome: sigla } })).id;
}

async function gravar(chave: string, valor: object | number, concursoId: string | null = null) {
  await obterPrisma().configuracoes.create({ data: { chave, valor_json: valor, concurso_id: concursoId } });
}

describe('lerConfiguracao', () => {
  it('BASE-19 devolve o valor do concurso quando ele tem linha própria', async () => {
    const cacd = await criarConcurso('CACD_CFG');
    await gravar('faixas_cortes_pct', { A: 40, B: 60, C: 75 });
    await gravar('faixas_cortes_pct', { A: 30, B: 50, C: 70 }, cacd);
    expect(await lerConfiguracao('faixas_cortes_pct', cacd)).toEqual({ A: 30, B: 50, C: 70 });
  });

  it('BASE-19 devolve a linha global quando o concurso não tem linha própria', async () => {
    const outro = await criarConcurso('OUTRO_CFG');
    await gravar('free_apostilas', 8);
    expect(await lerConfiguracao('free_apostilas', outro)).toBe(8);
    expect(await lerConfiguracao('free_apostilas')).toBe(8);
  });

  it('BASE-19 sem concurso, ignora a linha de um concurso e lê a global', async () => {
    const cacd = await criarConcurso('CACD_GLOBAL');
    await gravar('free_discursivas', 2);
    await gravar('free_discursivas', 5, cacd);
    expect(await lerConfiguracao('free_discursivas')).toBe(2);
  });

  it('BASE-20 lança erro citando a chave quando ela não existe para o concurso nem globalmente', async () => {
    const cacd = await criarConcurso('CACD_SEM');
    await expect(lerConfiguracao('limite_login_por_minuto', cacd)).rejects.toThrow('limite_login_por_minuto');
    await expect(lerConfiguracao('limite_requisicoes_por_minuto')).rejects.toThrow('limite_requisicoes_por_minuto');
  });

  it('BASE-20 só existe a linha de outro concurso: lança erro em vez de usar o valor dele', async () => {
    const [a, b] = [await criarConcurso('CONC_A'), await criarConcurso('CONC_B')];
    await gravar('cronograma_recalculos_por_hora', 20, a);
    await expect(lerConfiguracao('cronograma_recalculos_por_hora', b)).rejects.toThrow('cronograma_recalculos_por_hora');
  });
});
