import { Aviso, SUCESSOS } from '@kofi/ui';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { obterSessaoValida } from '../../../../servidor/auth/sessao-valida';
import { FormularioEntrar } from './formulario-entrar';

type Busca = { redefinida?: string | string[] };

/**
 * Login do Admin. Quem já tem sessão vai para a própria área (ADMAUTH-12, ADMAUTH-16). Depois da troca
 * de senha pelo link, `?redefinida=1` mostra o aviso de senha redefinida (ADMAUTH-27).
 */
export default async function PaginaEntrar({ searchParams }: { searchParams?: Promise<Busca> } = {}) {
  const sessao = await obterSessaoValida(await headers());
  if (sessao) redirect(sessao.user.papel === 'admin' ? '/admin' : '/inicio');
  const { redefinida } = (await searchParams) ?? {};
  return (
    <>
      <h1 className="mb-6 text-secao font-semibold text-texto">Entrar no Admin</h1>
      {redefinida === '1' && (
        <div className="mb-4">
          <Aviso tipo="sucesso" titulo={SUCESSOS.senha_redefinida.texto}>
            {null}
          </Aviso>
        </div>
      )}
      <FormularioEntrar />
    </>
  );
}
