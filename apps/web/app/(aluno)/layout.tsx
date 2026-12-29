import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { garantirConcursoEscolhido } from '../../servidor/concurso/concurso-do-aluno';
import { acessoDaArea } from '../../servidor/acesso/decidir-acesso-pagina';
import { lerBotaoUpgrade } from '../../servidor/destravamento/oferta';
import { CascaAluno } from './_casca/casca-aluno';

/**
 * Área do aluno. Confere o acesso de novo: uma requisição que o proxy não viu não chega à casca. Sem concurso
 * escolhido e sem um único concurso ativo para gravar sozinho, o aluno escolhe em `/concurso` (CHECKOUT-01, CHECKOUT-02).
 */
export default async function LayoutAluno({ children }: { children: ReactNode }) {
  const acesso = await acessoDaArea('aluno', await headers());
  if (acesso.tipo === 'redirecionar') redirect(acesso.para);
  const { id, name, email } = acesso.sessao.user;
  const concurso = await garantirConcursoEscolhido(id);
  if (concurso.tipo === 'escolher') redirect('/concurso');
  const mostrarUpgrade = await lerBotaoUpgrade(id, concurso.concursoId);
  return (
    <CascaAluno usuario={{ nome: name, email }} mostrarUpgrade={mostrarUpgrade}>
      {children}
    </CascaAluno>
  );
}
