import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { acessoDaArea } from '../../../../servidor/acesso/decidir-acesso-pagina';

/** Abre uma página de importação: só o Admin entra, os demais são redirecionados (ARVORE-22, IMPQ-22); devolve o concurso pedido em `?concurso=`. */
export async function abrirPaginaDeImportacao(searchParams: Promise<{ concurso?: string | string[] }>): Promise<string | undefined> {
  const acesso = await acessoDaArea('admin', await headers());
  if (acesso.tipo === 'redirecionar') redirect(acesso.para);
  const { concurso } = await searchParams;
  return typeof concurso === 'string' ? concurso : undefined;
}
