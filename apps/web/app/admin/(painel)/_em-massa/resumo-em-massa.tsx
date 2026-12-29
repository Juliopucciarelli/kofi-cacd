'use client';

import type { MotivoRecusa, Recusado } from '@kofi/contracts';
import { Aviso, MOTIVOS_RECUSA_EM_MASSA } from '@kofi/ui';

// Faltar o texto de um motivo do contrato quebra o typecheck.
const TEXTO_DO_MOTIVO: Record<MotivoRecusa, string> = MOTIVOS_RECUSA_EM_MASSA;

type PropsResumo = {
  /** As contagens já escritas, na ordem da tela: "3 excluídos.", "1 recusados.". */
  frases: string[];
  recusados: Recusado[];
};

/**
 * O resultado de uma ação em massa, fixo no topo da lista: as contagens e, quando houver, cada recusado com o
 * código e o motivo (ARVORE-36, ARVORE-44, ARVORE-50, ARVORE-51). O item que não existe mais não tem código.
 */
export function ResumoEmMassa({ frases, recusados }: PropsResumo) {
  return (
    <Aviso tipo={recusados.length > 0 ? 'aviso' : 'sucesso'} titulo={frases.join(' ')} dispensavel>
      {recusados.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {recusados.map(({ id, codigo, motivo }) => (
            <li key={id}>
              {codigo ?? 'Item'}: {TEXTO_DO_MOTIVO[motivo]}
            </li>
          ))}
        </ul>
      )}
    </Aviso>
  );
}
