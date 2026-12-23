import { DocumentoJuridico } from '../_componentes/documento-juridico';
import { PRIVACIDADE } from '../_textos/privacidade';

/** Política de Privacidade (LGPD) v1.1, aberta com ou sem sessão (AUTH-19, AUTH-20). */
export default function PaginaPrivacidade() {
  return <DocumentoJuridico blocos={PRIVACIDADE} />;
}
