'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CAMPO_DO_PASSAPORTE, type CodigoPassaporte, PrecosRes, SalvarPrecosReq } from '@kofi/contracts';
import { calcularPrecoPix, formatarMoeda } from '@kofi/core';
import { Botao, CampoMoeda, CampoPercentual, chaveDoErro, Formulario, useFeedback } from '@kofi/ui';
import { useForm, useWatch } from 'react-hook-form';
import { apiCliente } from '../../../../cliente/api-cliente';

const { shape } = SalvarPrecosReq;
/** O preço cheio sem o `null`: o de um plano que já existe não pode ficar vazio (PLANOS-06). */
const PrecoPreenchido = shape.precoIniciante.unwrap().unwrap();
const DescontoValido = shape.descontoPixPontosBase.unwrap();

/** O schema do contrato, com o preço de cada plano que já existe obrigatório; o servidor confere de novo. */
function esquemaDoFormulario(precos: PrecosRes) {
  const existe = (codigo: CodigoPassaporte) => precos.planos.some((plano) => plano.codigo === codigo && plano.precoCentavos !== null);
  return SalvarPrecosReq.omit({ concursoId: true }).extend({
    precoIniciante: existe('PASSAPORTE_INICIANTE') ? PrecoPreenchido : shape.precoIniciante,
    precoAvancado: existe('PASSAPORTE_AVANCADO') ? PrecoPreenchido : shape.precoAvancado,
  });
}

/** Os valores do formulário a partir dos preços gravados. */
function valoresDe(precos: PrecosRes) {
  const precoDe = (codigo: CodigoPassaporte) => precos.planos.find((plano) => plano.codigo === codigo)?.precoCentavos ?? null;
  return {
    precoIniciante: precoDe('PASSAPORTE_INICIANTE'),
    precoAvancado: precoDe('PASSAPORTE_AVANCADO'),
    descontoPixPontosBase: precos.descontoPixPontosBase,
  };
}

/** "Pix: R$ …" com o preço e o desconto digitados, antes de salvar; com um dos dois inválido, nada (PLANOS-02, PLANOS-03). */
function PrecoPix({ campo }: { campo: (typeof CAMPO_DO_PASSAPORTE)[CodigoPassaporte] }) {
  const [preco, desconto] = useWatch({ name: [campo, 'descontoPixPontosBase'] });
  const precoOk = PrecoPreenchido.safeParse(preco);
  const descontoOk = DescontoValido.safeParse(desconto);
  if (!precoOk.success || !descontoOk.success) return null;
  return <p className="text-corpo text-texto-secundario">Pix: {formatarMoeda(calcularPrecoPix(precoOk.data, descontoOk.data))}</p>;
}

/** O preço cheio de cada Passaporte e o desconto do Pix do concurso; "Salvar" grava e mostra "Preços salvos." (PLANOS-01, PLANOS-04). */
export function FormularioPrecos({ precos }: { precos: PrecosRes }) {
  const feedback = useFeedback();
  const form = useForm({ resolver: zodResolver(esquemaDoFormulario(precos)), mode: 'onTouched', defaultValues: valoresDe(precos) });
  const { dirtyFields } = form.formState;

  // Só os campos que o Admin alterou vão ao servidor (PLANOS-19); sem nenhum, nada a gravar.
  const salvar = async (valores: Omit<SalvarPrecosReq, 'concursoId'>) => {
    const alterados = (Object.keys(valores) as (keyof typeof valores)[]).filter((campo) => dirtyFields[campo]);
    if (alterados.length === 0) {
      feedback.sucesso('precos_salvos');
      return;
    }
    try {
      const corpo = { concursoId: precos.concurso.id, ...Object.fromEntries(alterados.map((campo) => [campo, valores[campo]])) };
      const salvos = await apiCliente('/api/v1/admin/planos', { metodo: 'PUT', corpo, esquema: PrecosRes });
      feedback.sucesso('precos_salvos');
      form.reset(valoresDe(salvos));
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
    }
  };

  return (
    <Formulario form={form} aoEnviar={salvar} className="flex max-w-xl flex-col gap-6">
      {precos.planos.map((plano) => (
        <section key={plano.codigo} aria-label={plano.nome} className="flex flex-col gap-2">
          <h2 className="text-cartao font-semibold text-texto">{plano.nome}</h2>
          <CampoMoeda nome={CAMPO_DO_PASSAPORTE[plano.codigo]} rotulo="Preço cheio" />
          <PrecoPix campo={CAMPO_DO_PASSAPORTE[plano.codigo]} />
        </section>
      ))}
      <CampoPercentual nome="descontoPixPontosBase" rotulo="Desconto do Pix (%)" />
      <div className="flex justify-end">
        <Botao variante="primario" type="submit" carregando={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Salvando…' : 'Salvar'}
        </Botao>
      </div>
    </Formulario>
  );
}
