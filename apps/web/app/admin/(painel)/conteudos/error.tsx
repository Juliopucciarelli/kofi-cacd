'use client';

import { EstadoErro } from '@kofi/ui';

/** Falha ao carregar os conteúdos. "Tentar novamente" busca a página de novo. */
export default function ErroConteudos({ retry }: { error: unknown; retry: () => void }) {
  return <EstadoErro oQueFalhou="Não foi possível carregar as apostilas." aoTentarNovamente={retry} />;
}
