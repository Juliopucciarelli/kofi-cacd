import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { acessoDaArea } from '../../../servidor/acesso/decidir-acesso-pagina';
import { garantirConcursoEscolhido, listarConcursosParaEscolha } from '../../../servidor/concurso/concurso-do-aluno';
import { MolduraEntrada } from '../../_publico/moldura-entrada';
import { ListaConcursos } from './lista-concursos';

/**
 * Escolha do concurso no primeiro acesso (AD-021). Fica fora do grupo `(aluno)`, cujo layout manda para cá.
 * Quem já tem concurso, ou tem um só para gravar sozinho, vai à Tela Inicial (CHECKOUT-01, CHECKOUT-04).
 */
export default async function PaginaEscolhaConcurso() {
  const acesso = await acessoDaArea('aluno', await headers());
  if (acesso.tipo === 'redirecionar') redirect(acesso.para);
  const situacao = await garantirConcursoEscolhido(acesso.sessao.user.id);
  if (situacao.tipo === 'escolhido') redirect('/inicio');
  const concursos = await listarConcursosParaEscolha();
  return (
    <MolduraEntrada>
      <h1 className="text-secao font-semibold text-texto">Escolha seu concurso</h1>
      <ListaConcursos concursos={concursos} />
    </MolduraEntrada>
  );
}
