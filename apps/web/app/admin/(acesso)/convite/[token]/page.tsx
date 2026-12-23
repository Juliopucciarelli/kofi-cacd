import { CODIGOS_ERRO } from '@kofi/core';
import { Aviso } from '@kofi/ui';
import { buscarConviteValido } from '../../../../../servidor/admins/aceitar-convite';
import { FormularioAceitarConvite } from './formulario-aceitar-convite';

/** Aceitar o convite: o e-mail convidado e o formulário, ou o aviso de link sem valor (ADMAUTH-18, ADMAUTH-19). */
export default async function PaginaConvite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const convite = await buscarConviteValido(token);
  return (
    <>
      <h1 className="mb-6 text-secao font-semibold text-texto">Aceitar convite</h1>
      {convite ? (
        <FormularioAceitarConvite token={token} email={convite.email} />
      ) : (
        <Aviso tipo="perigo" titulo={CODIGOS_ERRO.convite_invalido.mensagem}>
          {null}
        </Aviso>
      )}
    </>
  );
}
