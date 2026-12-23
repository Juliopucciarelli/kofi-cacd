'use client';

import { EstadoErro } from '@kofi/ui';

/** Falha ao carregar a lista de administradores (ADMAUTH-53). "Tentar novamente" busca a página de novo. */
export default function ErroAdmins({ retry }: { error: unknown; retry: () => void }) {
  return <EstadoErro oQueFalhou="Não foi possível carregar os administradores." aoTentarNovamente={retry} />;
}
