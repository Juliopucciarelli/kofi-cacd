import { DocumentoJuridico } from '../_componentes/documento-juridico';
import { TERMOS } from '../_textos/termos';

/** Termos de Uso v1.1, abertos com ou sem sessão (AUTH-19, AUTH-20). */
export default function PaginaTermos() {
  return <DocumentoJuridico blocos={TERMOS} />;
}
