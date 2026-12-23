import { DocumentoJuridico } from '../_componentes/documento-juridico';
import { REEMBOLSO } from '../_textos/reembolso';

/** Política de Cancelamento e Reembolso v1.1, aberta com ou sem sessão (AUTH-19, AUTH-20). */
export default function PaginaReembolso() {
  return <DocumentoJuridico blocos={REEMBOLSO} />;
}
