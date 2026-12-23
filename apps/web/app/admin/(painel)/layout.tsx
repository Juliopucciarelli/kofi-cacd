import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { acessoDaArea } from '../../../servidor/acesso/decidir-acesso-pagina';
import { CascaAdmin } from './_casca/casca-admin';

/** Área do Admin. Confere o acesso de novo: uma requisição que o proxy não viu não chega à casca. */
export default async function LayoutAdmin({ children }: { children: ReactNode }) {
  const acesso = await acessoDaArea('admin', await headers());
  if (acesso.tipo === 'redirecionar') redirect(acesso.para);
  const { name, email } = acesso.sessao.user;
  return <CascaAdmin usuario={{ nome: name, email }}>{children}</CascaAdmin>;
}
