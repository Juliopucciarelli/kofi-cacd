import type { Recurso } from '@kofi/core';

// Os atributos de cada recurso vêm da linha do item no banco, nunca digitados por quem chama
// (design.md, Must never N1).

/** Simulado: o nível e `simulado_free` decidem quem abre (ACESSO-02, ACESSO-04 a ACESSO-06, ACESSO-14, ACESSO-15). */
export function recursoDoSimulado(simulado: {
  id: string;
  concurso_id: string;
  nivel: 'iniciante' | 'avancado';
  simulado_free: boolean;
}): Recurso {
  return { tipo: 'simulado', id: simulado.id, nivel: simulado.nivel, simuladoFree: simulado.simulado_free, concursoId: simulado.concurso_id };
}

/** Apostila (`conteudos`): cada arquivo é um item da cota Free (ACESSO-23). */
export function recursoDaApostila(conteudo: { id: string; concurso_id: string }): Recurso {
  return { tipo: 'apostila', id: conteudo.id, concursoId: conteudo.concurso_id };
}

/** Questão: a origem decide a cota, e `cacd_oficial` nunca abre no Free (ACESSO-24, ACESSO-25). */
export function recursoDaQuestao(questao: { id: string; concurso_id: string; categoria_origem: 'cacd_oficial' | 'mesma_banca' | 'inedita' }): Recurso {
  return { tipo: 'questao', id: questao.id, origem: questao.categoria_origem, concursoId: questao.concurso_id };
}

/** Baralho de flashcards: o do subtópico (`assuntos`), um item da cota Free (ACESSO-27). */
export function recursoDoBaralho(assunto: { id: string; concurso_id: string }): Recurso {
  return { tipo: 'baralho', id: assunto.id, concursoId: assunto.concurso_id };
}

/** Dossiê de Atualidades: `amostra_free` abre para todos (ACESSO-28). */
export function recursoDoDossie(dossie: { id: string; concurso_id: string; amostra_free: boolean }): Recurso {
  return { tipo: 'dossie', id: dossie.id, amostraFree: dossie.amostra_free, concursoId: dossie.concurso_id };
}

/** Correção de discursiva: o id é o da submissão, gerado uma vez por chave de idempotência (ACESSO-32). */
export function recursoDaCorrecao(submissao: { id: string; concurso_id: string }): Recurso & { tipo: 'discursiva_correcao' } {
  return { tipo: 'discursiva_correcao', id: submissao.id, concursoId: submissao.concurso_id };
}

/** Erros de um simulado no Caderno de Erros: valem as licenças do nível dele (ACESSO-35). */
export function recursoDosErrosDoSimulado(simulado: { id: string; concurso_id: string; nivel: 'iniciante' | 'avancado' }): Recurso {
  return { tipo: 'erros_simulado_caderno', simuladoId: simulado.id, nivel: simulado.nivel, concursoId: simulado.concurso_id };
}
