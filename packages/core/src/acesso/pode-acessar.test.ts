import { describe, expect, it } from 'vitest';
import { podeAcessar } from './pode-acessar.ts';
import { type LicencasDoAluno, limiteDaCota, RECURSOS_ABERTOS, type Recurso } from './recursos.ts';

const CONCURSO = '0193f6a0-0000-7000-8000-00000000c0c0';
const FREE: LicencasDoAluno = { produtos: [], simuladosComprados: [] };
const com = (...codigos: string[]): LicencasDoAluno => ({
  produtos: codigos.map((codigo) => ({ codigo, escopoExtra: null })),
  simuladosComprados: [],
});
const apostila: Recurso = { tipo: 'apostila', id: '0193f6a0-0000-7000-8000-0000000a0001', concursoId: CONCURSO };
const consumo = (contados: number, jaContado = false) => ({ jaContado, contados, limite: 8 });

const LIBERADO = { permitido: true, contar: false };
const RECUSADO_PLANO = { permitido: false, motivo: 'plano' };
const ID = '0193f6a0-0000-7000-8000-0000000b0001';
const questao = (origem: 'cacd_oficial' | 'mesma_banca' | 'inedita'): Recurso => ({ tipo: 'questao', id: ID, origem, concursoId: CONCURSO });
const simulado = (nivel: 'iniciante' | 'avancado', simuladoFree = false): Recurso => ({ tipo: 'simulado', id: ID, nivel, simuladoFree, concursoId: CONCURSO });
const treinoLivre: Recurso = { tipo: 'treino_livre', concursoId: CONCURSO };
const baralho: Recurso = { tipo: 'baralho', id: ID, concursoId: CONCURSO };
const dossie: Recurso = { tipo: 'dossie', id: ID, amostraFree: false, concursoId: CONCURSO };
const discursiva: Recurso = { tipo: 'discursiva_correcao', id: ID, concursoId: CONCURSO };
const FRENTES = ['ING', 'ESP', 'FR', 'LIT'] as const;
const idiomas = (frente: (typeof FRENTES)[number]): Recurso[] => [
  { tipo: 'idiomas_teste_nivel', frente, id: ID, concursoId: CONCURSO },
  { tipo: 'idiomas_rodada', frente, id: ID, concursoId: CONCURSO },
  { tipo: 'idiomas_relatorio', frente, concursoId: CONCURSO },
];
const decidir = (licencas: LicencasDoAluno, recurso: Recurso) => podeAcessar({ licencas, recurso });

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

describe('podeAcessar: Passaportes e avulsos', () => {
  it.each(['iniciante', 'avancado'] as const)('ACESSO-02 o aluno Free abre o simulado %s com simulado_free, sem cota', (nivel) => {
    expect(decidir(FREE, simulado(nivel, true))).toEqual(LIBERADO);
  });

  it.each(['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO'])('ACESSO-03 com %s libera questões de toda origem, Treino Livre, baralhos, dossiês e as 4 frentes', (codigo) => {
    const recursos = [questao('cacd_oficial'), questao('mesma_banca'), questao('inedita'), treinoLivre, baralho, dossie, ...FRENTES.flatMap(idiomas)];
    for (const recurso of recursos) expect(decidir(com(codigo), recurso)).toEqual(LIBERADO);
  });

  it.each(['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO'])('ACESSO-04 com %s libera o simulado iniciante que não é gratuito', (codigo) => {
    expect(decidir(com(codigo), simulado('iniciante'))).toEqual(LIBERADO);
  });

  it('ACESSO-05 com Passaporte Avançado libera o simulado avançado e a correção de discursiva', () => {
    expect(decidir(com('PASSAPORTE_AVANCADO'), simulado('avancado'))).toEqual(LIBERADO);
    expect(decidir(com('PASSAPORTE_AVANCADO'), discursiva)).toEqual(LIBERADO);
  });

  it('ACESSO-06 com Passaporte Iniciante recusa o simulado avançado sem simulado_free com o motivo plano', () => {
    expect(decidir(com('PASSAPORTE_INICIANTE'), simulado('avancado'))).toEqual(RECUSADO_PLANO);
  });

  it('ACESSO-07 com AVULSO_APOSTILAS libera a apostila e não libera o Treino Livre', () => {
    expect(decidir(com('AVULSO_APOSTILAS'), apostila)).toEqual(LIBERADO);
    expect(decidir(com('AVULSO_APOSTILAS'), treinoLivre)).toEqual(RECUSADO_PLANO);
  });

  it('ACESSO-08 com AVULSO_QUESTOES libera questões de toda origem e o Treino Livre, e a apostila ainda pede a cota', () => {
    for (const recurso of [questao('cacd_oficial'), questao('mesma_banca'), questao('inedita'), treinoLivre]) {
      expect(decidir(com('AVULSO_QUESTOES'), recurso)).toEqual(LIBERADO);
    }
    expect(decidir(com('AVULSO_QUESTOES'), apostila)).toEqual({ precisaConsumo: { chave: 'apostila', recursoId: apostila.id } });
  });

  it('ACESSO-09 com AVULSO_FLASHCARDS libera os baralhos e não libera o Treino Livre', () => {
    expect(decidir(com('AVULSO_FLASHCARDS'), baralho)).toEqual(LIBERADO);
    expect(decidir(com('AVULSO_FLASHCARDS'), treinoLivre)).toEqual(RECUSADO_PLANO);
  });

  it('ACESSO-10 com AVULSO_ATUALIDADES libera o dossiê que não é amostra e não libera o Treino Livre', () => {
    expect(decidir(com('AVULSO_ATUALIDADES'), dossie)).toEqual(LIBERADO);
    expect(decidir(com('AVULSO_ATUALIDADES'), treinoLivre)).toEqual(RECUSADO_PLANO);
  });

  it('ACESSO-11 com AVULSO_IDIOMAS_4 libera Teste de Nível, rodadas e relatório nas 4 frentes', () => {
    for (const recurso of FRENTES.flatMap(idiomas)) expect(decidir(com('AVULSO_IDIOMAS_4'), recurso)).toEqual(LIBERADO);
  });

  it('ACESSO-12 com AVULSO_IDIOMA_1 de ESP libera só a frente ESP', () => {
    const licencas: LicencasDoAluno = { produtos: [{ codigo: 'AVULSO_IDIOMA_1', escopoExtra: 'ESP' }], simuladosComprados: [] };
    for (const recurso of idiomas('ESP')) expect(decidir(licencas, recurso)).toEqual(LIBERADO);
    // Nas outras frentes vale a degustação do Free: Teste de Nível e rodadas pedem a cota, o relatório abre (ACESSO-29).
    for (const frente of ['ING', 'FR', 'LIT'] as const) {
      for (const recurso of idiomas(frente)) {
        expect(decidir(licencas, recurso)).toEqual(recurso.tipo === 'idiomas_relatorio' ? LIBERADO : { precisaConsumo: expect.objectContaining({ chave: `${recurso.tipo}:${frente}` }) });
      }
    }
  });

  it('ACESSO-13 com AVULSO_DISCURSIVAS libera a correção de discursiva; o Passaporte Iniciante não', () => {
    expect(decidir(com('AVULSO_DISCURSIVAS'), discursiva)).toEqual(LIBERADO);
    expect(decidir(com('PASSAPORTE_INICIANTE'), discursiva)).not.toEqual(LIBERADO);
  });

  it('ACESSO-14 cada pacote de simulados libera só o seu nível', () => {
    expect(decidir(com('AVULSO_SIM_INI_CICLO'), simulado('iniciante'))).toEqual(LIBERADO);
    expect(decidir(com('AVULSO_SIM_INI_CICLO'), simulado('avancado'))).toEqual(RECUSADO_PLANO);
    expect(decidir(com('AVULSO_SIM_ADV_CICLO'), simulado('avancado'))).toEqual(LIBERADO);
    expect(decidir(com('AVULSO_SIM_ADV_CICLO'), simulado('iniciante'))).toEqual(RECUSADO_PLANO);
  });

  it('ACESSO-16 licenças se somam: apostilas e questões juntas liberam os dois, em qualquer ordem', () => {
    for (const licencas of [com('AVULSO_APOSTILAS', 'AVULSO_QUESTOES'), com('AVULSO_QUESTOES', 'AVULSO_APOSTILAS')]) {
      expect(decidir(licencas, apostila)).toEqual(LIBERADO);
      expect(decidir(licencas, treinoLivre)).toEqual(LIBERADO);
    }
  });
});

describe('podeAcessar: cotas do Free', () => {
  it('ACESSO-21 o item já contado abre sem contar de novo, mesmo com o limite atingido ou passado', () => {
    for (const recurso of [apostila, questao('mesma_banca'), questao('inedita'), baralho]) {
      expect(podeAcessar({ licencas: FREE, recurso, consumo: consumo(8, true) })).toEqual(LIBERADO);
      expect(podeAcessar({ licencas: FREE, recurso, consumo: consumo(12, true) })).toEqual(LIBERADO);
    }
  });

  it('ACESSO-22 com a licença do módulo, nenhum item pede consumo nem manda contar', () => {
    const pares: [string, Recurso][] = [
      ['AVULSO_APOSTILAS', apostila],
      ['AVULSO_QUESTOES', questao('mesma_banca')],
      ['AVULSO_QUESTOES', questao('inedita')],
      ['AVULSO_FLASHCARDS', baralho],
    ];
    for (const [codigo, recurso] of pares) {
      expect(decidir(com(codigo), recurso)).toEqual(LIBERADO);
      expect(podeAcessar({ licencas: com(codigo), recurso, consumo: consumo(3) })).toEqual(LIBERADO);
    }
  });

  it('ACESSO-24 a questão pede a cota da sua origem: mesma_banca e inedita têm chaves separadas', () => {
    expect(decidir(FREE, questao('mesma_banca'))).toEqual({ precisaConsumo: { chave: 'questao_mesma_banca', recursoId: ID } });
    expect(decidir(FREE, questao('inedita'))).toEqual({ precisaConsumo: { chave: 'questao_inedita', recursoId: ID } });
    expect(podeAcessar({ licencas: FREE, recurso: questao('inedita'), consumo: { jaContado: false, contados: 39, limite: 40 } })).toEqual({
      permitido: true,
      contar: true,
    });
    expect(podeAcessar({ licencas: FREE, recurso: questao('inedita'), consumo: { jaContado: false, contados: 40, limite: 40 } })).toEqual({
      permitido: false,
      motivo: 'cota_free_esgotada',
    });
  });

  it('ACESSO-25 sem licença de questões, a questão cacd_oficial é recusada com o motivo cacd_oficial e não pede consumo', () => {
    const recusa = { permitido: false, motivo: 'cacd_oficial' };
    for (const licencas of [FREE, com('AVULSO_APOSTILAS', 'AVULSO_FLASHCARDS')]) {
      expect(decidir(licencas, questao('cacd_oficial'))).toEqual(recusa);
      expect(podeAcessar({ licencas, recurso: questao('cacd_oficial'), consumo: consumo(0) })).toEqual(recusa);
    }
  });

  it('ACESSO-26 sem Passaporte nem AVULSO_QUESTOES, o Treino Livre é recusado com o motivo plano', () => {
    for (const licencas of [FREE, com('AVULSO_APOSTILAS', 'AVULSO_FLASHCARDS', 'AVULSO_ATUALIDADES', 'AVULSO_IDIOMAS_4', 'AVULSO_DISCURSIVAS')]) {
      expect(decidir(licencas, treinoLivre)).toEqual(RECUSADO_PLANO);
    }
  });

  it('ACESSO-27 o baralho pede a cota "baralho" com o id do subtópico e conta até o limite', () => {
    expect(decidir(FREE, baralho)).toEqual({ precisaConsumo: { chave: 'baralho', recursoId: ID } });
    expect(podeAcessar({ licencas: FREE, recurso: baralho, consumo: consumo(7) })).toEqual({ permitido: true, contar: true });
    expect(podeAcessar({ licencas: FREE, recurso: baralho, consumo: consumo(8) })).toEqual({ permitido: false, motivo: 'cota_free_esgotada' });
  });

  it('ACESSO-28 sem licença de Atualidades, o dossiê amostra_free abre sem cota e os outros são recusados com o motivo plano', () => {
    expect(decidir(FREE, { ...dossie, amostraFree: true })).toEqual(LIBERADO);
    expect(decidir(FREE, dossie)).toEqual(RECUSADO_PLANO);
  });

  it('ACESSO-29 sem licença, cada frente tem a sua cota de Teste de Nível e de rodadas, e o relatório abre sem cota', () => {
    for (const frente of FRENTES) {
      const [testeNivel, rodada, relatorio] = idiomas(frente) as [Recurso, Recurso, Recurso];
      expect(decidir(FREE, testeNivel)).toEqual({ precisaConsumo: { chave: `idiomas_teste_nivel:${frente}`, recursoId: ID } });
      expect(decidir(FREE, rodada)).toEqual({ precisaConsumo: { chave: `idiomas_rodada:${frente}`, recursoId: ID } });
      expect(decidir(FREE, relatorio)).toEqual(LIBERADO);
    }
  });

  it('ACESSO-29 o limite do Teste de Nível é 1 por frente e o das rodadas vem de free_rodadas_idiomas_por_frente', () => {
    for (const frente of FRENTES) {
      expect(limiteDaCota(`idiomas_teste_nivel:${frente}`)).toBe(1);
      expect(limiteDaCota(`idiomas_rodada:${frente}`)).toBe('free_rodadas_idiomas_por_frente');
    }
    expect(limiteDaCota('discursiva')).toBe('free_discursivas');
  });

  it('ACESSO-30 com o Teste de Nível feito, ou as 3 rodadas, o próximo da frente é recusado com cota_free_esgotada', () => {
    const [testeNivel, rodada] = idiomas('ING') as [Recurso, Recurso];
    expect(podeAcessar({ licencas: FREE, recurso: testeNivel, consumo: { jaContado: false, contados: 1, limite: 1 } })).toEqual({ permitido: false, motivo: 'cota_free_esgotada' });
    expect(podeAcessar({ licencas: FREE, recurso: rodada, consumo: { jaContado: false, contados: 2, limite: 3 } })).toEqual({ permitido: true, contar: true });
    expect(podeAcessar({ licencas: FREE, recurso: rodada, consumo: { jaContado: false, contados: 3, limite: 3 } })).toEqual({ permitido: false, motivo: 'cota_free_esgotada' });
  });

  it('ACESSO-32 sem licença de Discursivas, a correção de qualquer discursiva pede a cota "discursiva", inclusive com o Passaporte Iniciante', () => {
    for (const licencas of [FREE, com('PASSAPORTE_INICIANTE')]) {
      expect(decidir(licencas, discursiva)).toEqual({ precisaConsumo: { chave: 'discursiva', recursoId: ID } });
    }
    expect(podeAcessar({ licencas: FREE, recurso: discursiva, consumo: { jaContado: false, contados: 2, limite: 2 } })).toEqual({ permitido: false, motivo: 'cota_free_esgotada' });
  });

  it('ACESSO-34 sem licença que cubra, o simulado sem simulado_free é recusado com o motivo plano', () => {
    for (const nivel of ['iniciante', 'avancado'] as const) {
      expect(decidir(FREE, simulado(nivel))).toEqual(RECUSADO_PLANO);
      expect(decidir(com('AVULSO_APOSTILAS', 'AVULSO_QUESTOES'), simulado(nivel))).toEqual(RECUSADO_PLANO);
    }
  });

  it('ACESSO-35 os erros do simulado no Caderno de Erros abrem com Passaporte, o pacote do nível ou a compra unitária, e só com eles', () => {
    const erros = (nivel: 'iniciante' | 'avancado'): Recurso => ({ tipo: 'erros_simulado_caderno', simuladoId: ID, nivel, concursoId: CONCURSO });
    for (const nivel of ['iniciante', 'avancado'] as const) {
      expect(decidir(com('PASSAPORTE_INICIANTE'), erros(nivel))).toEqual(LIBERADO);
      expect(decidir(com('PASSAPORTE_AVANCADO'), erros(nivel))).toEqual(LIBERADO);
      expect(decidir({ produtos: [], simuladosComprados: [ID] }, erros(nivel))).toEqual(LIBERADO);
      expect(decidir(FREE, erros(nivel))).toEqual(RECUSADO_PLANO);
      expect(decidir({ produtos: [], simuladosComprados: ['0193f6a0-0000-7000-8000-0000000b0002'] }, erros(nivel))).toEqual(RECUSADO_PLANO);
    }
    expect(decidir(com('AVULSO_SIM_INI_CICLO'), erros('iniciante'))).toEqual(LIBERADO);
    expect(decidir(com('AVULSO_SIM_INI_CICLO'), erros('avancado'))).toEqual(RECUSADO_PLANO);
    expect(decidir(com('AVULSO_SIM_ADV_CICLO'), erros('avancado'))).toEqual(LIBERADO);
    expect(decidir(com('AVULSO_SIM_ADV_CICLO'), erros('iniciante'))).toEqual(RECUSADO_PLANO);
  });
});
