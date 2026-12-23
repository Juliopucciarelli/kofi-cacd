import type { Recurso } from '@kofi/core';

// Os atributos de cada recurso vêm da linha do item no banco, nunca digitados por quem chama
// (design.md, Must never N1).

/** Apostila (`conteudos`): cada arquivo é um item da cota Free (ACESSO-23). */
export function recursoDaApostila(conteudo: { id: string; concurso_id: string }): Recurso {
  return { tipo: 'apostila', id: conteudo.id, concursoId: conteudo.concurso_id };
}
