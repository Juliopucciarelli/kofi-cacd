import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { acessoDaArea } from '../../servidor/acesso/decidir-acesso-pagina';
import { CascaAluno } from './_casca/casca-aluno';

/** Área do aluno. Confere o acesso de novo: uma requisição que o proxy não viu não chega à casca. */
export default async function LayoutAluno({ children }: { children: ReactNode }) {
  const acesso = await acessoDaArea('aluno', await headers());
  if (acesso.tipo === 'redirecionar') redirect(acesso.para);
  const { name, email } = acesso.sessao.user;
  return <CascaAluno usuario={{ nome: name, email }}>{children}</CascaAluno>;
}
