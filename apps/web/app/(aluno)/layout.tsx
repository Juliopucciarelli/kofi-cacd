import { CascaAplicacao } from '@kofi/ui';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { acessoDaArea } from '../../servidor/acesso/decidir-acesso-pagina';

/** Área do aluno. Confere o acesso de novo: uma requisição que o proxy não viu não chega à casca. */
export default async function LayoutAluno({ children }: { children: ReactNode }) {
  const acesso = await acessoDaArea(await headers());
  if (acesso.tipo === 'redirecionar') redirect(acesso.para);
  return <CascaAplicacao>{children}</CascaAplicacao>;
}
