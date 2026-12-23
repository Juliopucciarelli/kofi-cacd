import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { obterSessaoValida } from '../../../../servidor/auth/sessao-valida';
import { FormularioEntrar } from './formulario-entrar';

/** Login do Admin. Quem já tem sessão vai para a própria área (ADMAUTH-12, ADMAUTH-16). */
export default async function PaginaEntrar() {
  const sessao = await obterSessaoValida(await headers());
  if (sessao) redirect(sessao.user.papel === 'admin' ? '/admin' : '/inicio');
  return (
    <>
      <h1 className="mb-6 text-secao font-semibold text-texto">Entrar no Admin</h1>
      <FormularioEntrar />
    </>
  );
}
