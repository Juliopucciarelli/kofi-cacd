import { AvisoDoErro } from '../_componentes/aviso-do-erro';
import { LinkVoltarAoLogin } from '../_componentes/link-voltar-ao-login';
import { FormularioNovaSenha } from './formulario-nova-senha';
import { FormularioPedirRedefinicao } from './formulario-pedir-redefinicao';

type Busca = { token?: string | string[]; error?: string | string[] };

/**
 * Redefinição de senha. Sem token: pedir o link. Com token: a senha nova. Com `error=INVALID_TOKEN`, que o
 * Better Auth põe quando o link não vale: o aviso, sem formulário (ADMAUTH-24, ADMAUTH-27, ADMAUTH-28).
 */
export default async function PaginaRedefinirSenha({ searchParams }: { searchParams: Promise<Busca> }) {
  const { token, error } = await searchParams;
  if (error !== undefined) {
    return (
      <>
        <h1 className="mb-6 text-secao font-semibold text-texto">Redefinir senha</h1>
        <div className="flex flex-col gap-4">
          <AvisoDoErro erro={{ codigo: 'link_invalido' }} />
          <LinkVoltarAoLogin />
        </div>
      </>
    );
  }
  return (
    <>
      <h1 className="mb-6 text-secao font-semibold text-texto">{typeof token === 'string' ? 'Criar senha nova' : 'Redefinir senha'}</h1>
      {typeof token === 'string' ? <FormularioNovaSenha token={token} /> : <FormularioPedirRedefinicao />}
    </>
  );
}
