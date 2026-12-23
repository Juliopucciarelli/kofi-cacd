'use client';

import { EstadoErro } from '@kofi/ui';

/** Falha ao carregar a auditoria. "Tentar novamente" busca a página de novo. */
export default function ErroAuditoria({ retry }: { error: unknown; retry: () => void }) {
  return <EstadoErro oQueFalhou="Não foi possível carregar a auditoria." aoTentarNovamente={retry} />;
}
