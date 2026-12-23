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
