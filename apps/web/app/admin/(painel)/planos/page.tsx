import { lerPrecosDoAdmin } from '../../../../servidor/planos/precos';
import { abrirPaginaDeImportacao } from '../_importacao/abrir-pagina';
import { TelaPlanos } from './tela-planos';

/** Planos e Vouchers: o concurso, o preço cheio dos 2 Passaportes dele e o desconto do Pix (PLANOS-01, AD-019). */
export default async function PaginaPlanos({ searchParams }: { searchParams: Promise<{ concurso?: string | string[] }> }) {
  const { concursos, precos } = await lerPrecosDoAdmin(await abrirPaginaDeImportacao(searchParams));
  return <TelaPlanos concursos={concursos.map(({ id, nome }) => ({ valor: id, rotulo: nome }))} precos={precos} />;
}
