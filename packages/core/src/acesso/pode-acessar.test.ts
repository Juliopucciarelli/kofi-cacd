import { describe, expect, it } from 'vitest';
import { podeAcessar } from './pode-acessar.ts';
import { type LicencasDoAluno, RECURSOS_ABERTOS, type Recurso } from './recursos.ts';

const CONCURSO = '0193f6a0-0000-7000-8000-00000000c0c0';
const FREE: LicencasDoAluno = { produtos: [], simuladosComprados: [] };
const com = (...codigos: string[]): LicencasDoAluno => ({
  produtos: codigos.map((codigo) => ({ codigo, escopoExtra: null })),
  simuladosComprados: [],
});
const apostila: Recurso = { tipo: 'apostila', id: '0193f6a0-0000-7000-8000-0000000a0001', concursoId: CONCURSO };
const consumo = (contados: number, jaContado = false) => ({ jaContado, contados, limite: 8 });

describe('podeAcessar', () => {
  it.each(RECURSOS_ABERTOS)('ACESSO-01 libera %s ao aluno Free sem gastar cota', (tipo) => {
    expect(podeAcessar({ licencas: FREE, recurso: { tipo, concursoId: CONCURSO } })).toEqual({ permitido: true, contar: false });
  });

  it.each(['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO'])('ACESSO-03 com %s libera a apostila sem pedir consumo nem contar', (codigo) => {
    expect(podeAcessar({ licencas: com(codigo), recurso: apostila })).toEqual({ permitido: true, contar: false });
    expect(podeAcessar({ licencas: com(codigo), recurso: apostila, consumo: consumo(8) })).toEqual({ permitido: true, contar: false });
  });

  it('ACESSO-19 sem licença, a apostila pede o consumo da cota "apostila" com o id do arquivo', () => {
    expect(podeAcessar({ licencas: FREE, recurso: apostila })).toEqual({ precisaConsumo: { chave: 'apostila', recursoId: apostila.id } });
  });

  it('ACESSO-19 sem licença e com 7 de 8 contadas, libera a apostila nova e manda contá-la', () => {
    expect(podeAcessar({ licencas: FREE, recurso: apostila, consumo: consumo(7) })).toEqual({ permitido: true, contar: true });
  });

  it('ACESSO-20 sem licença e com 8 de 8 contadas, recusa a apostila nova com cota_free_esgotada', () => {
    expect(podeAcessar({ licencas: FREE, recurso: apostila, consumo: consumo(8) })).toEqual({ permitido: false, motivo: 'cota_free_esgotada' });
  });
});
