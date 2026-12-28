import { beforeAll, describe, expect, it } from 'vitest';
import { criarApostilas, criarConcursoComFrentes, ligarApostilas } from '../../teste/conteudos';
import { listarApostilasDoAdmin } from './lista-apostilas';

let concursoId: string;
let ids: Record<string, string>;
let outraFrente: string;

beforeAll(async () => {
  ({ concursoId, ids } = await criarConcursoComFrentes('FRENTE15', { DI: ['DI-1.A', 'DI-1.B'], HB: ['HB-1.A'] }));
  ({ ids: { PI: outraFrente = '' } } = await criarConcursoComFrentes('FRENTE16', { PI: ['PI-1.A'] }));
  await criarApostilas(concursoId, [
    { codigo: 'DI-1.A-INICIANTE', trilha: 'iniciante' },
    { codigo: 'DI-1.A-AVANCADO', trilha: 'avancado' },
    { codigo: 'DI-1.B-AVANCADO', trilha: 'avancado' },
    { codigo: 'HB-1.A-AVANCADO', trilha: 'avancado' },
  ]);
  await ligarApostilas(concursoId, {
    'DI-1.A-INICIANTE': ids['DI-1.A'] ?? '',
    'DI-1.A-AVANCADO': ids['DI-1.A'] ?? '',
    'DI-1.B-AVANCADO': ids['DI-1.B'] ?? '',
    'HB-1.A-AVANCADO': ids['HB-1.A'] ?? '',
  });
});

const codigosDa = async (filtros: { frente?: string; trilha?: 'iniciante' | 'avancado'; pagina?: number }) => {
  const { linhas, total, pagina } = await listarApostilasDoAdmin({ concursoId, ...filtros });
  return { codigos: linhas.map(({ codigo }) => codigo), total, pagina };
};

describe('lista de apostilas por frente', () => {
  it('ADMIMP-15 a frente lista só as apostilas cujo subtópico está sob ela, com o total, e combina com a trilha', async () => {
    expect(await codigosDa({ frente: ids.DI })).toEqual({ codigos: ['DI-1.A-AVANCADO', 'DI-1.A-INICIANTE', 'DI-1.B-AVANCADO'], total: 3, pagina: 1 });
    expect(await codigosDa({ frente: ids.HB })).toEqual({ codigos: ['HB-1.A-AVANCADO'], total: 1, pagina: 1 });
    expect(await codigosDa({ frente: ids.DI, trilha: 'avancado' })).toEqual({ codigos: ['DI-1.A-AVANCADO', 'DI-1.B-AVANCADO'], total: 2, pagina: 1 });
  });

  it('ADMIMP-16 a frente que não é do concurso, ou que não é frente, é ignorada e a lista vem sem o filtro', async () => {
    const todas = { codigos: ['DI-1.A-AVANCADO', 'DI-1.A-INICIANTE', 'DI-1.B-AVANCADO', 'HB-1.A-AVANCADO'], total: 4, pagina: 1 };
    expect(await codigosDa({ frente: outraFrente })).toEqual(todas);
    expect(await codigosDa({ frente: ids['DI-1.A'] })).toEqual(todas);
    expect(await codigosDa({ frente: 'nao-e-uuid' })).toEqual(todas);
  });
});
