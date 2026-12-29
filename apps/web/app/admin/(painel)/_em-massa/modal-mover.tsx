'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { NoDoRaioX } from '@kofi/contracts';
import { Botao, CampoSelecao, Formulario, Modal } from '@kofi/ui';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

const EscolhaDoDestino = z.object({
  frenteId: z.string(),
  itemId: z.string(),
  subtopicoId: z.uuid({ message: 'Escolha o subtópico.' }),
});

type EscolhaDoDestino = z.infer<typeof EscolhaDoDestino>;

type PropsModalMover = {
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  /** O Raio X do concurso que a página já carregou. */
  arvore: readonly NoDoRaioX[];
  /** Envia o movimento para o subtópico escolhido; o modal fecha depois. */
  aoMover: (subtopicoId: string) => Promise<void>;
};

const opcoesDe = (arvore: readonly NoDoRaioX[], nivel: NoDoRaioX['nivel'], paiId: string | null) =>
  arvore.filter((no) => no.nivel === nivel && no.paiId === paiId).map(({ id, codigo, nome }) => ({ valor: id, rotulo: `${codigo} · ${nome}` }));

/** Os três campos em cascata; montado só com o modal aberto, então cada abertura começa vazia. */
function FormularioMover({ arvore, aoMover, aoCancelar }: { arvore: readonly NoDoRaioX[]; aoMover: (subtopicoId: string) => Promise<void>; aoCancelar: () => void }) {
  const form = useForm<EscolhaDoDestino>({ resolver: zodResolver(EscolhaDoDestino), defaultValues: { frenteId: '', itemId: '', subtopicoId: '' } });
  const [frenteId, itemId] = useWatch({ control: form.control, name: ['frenteId', 'itemId'] });
  // Trocar a frente limpa item e subtópico; trocar o item limpa o subtópico (ARVORE-46).
  const trocarFrente = () => {
    form.setValue('itemId', '');
    form.setValue('subtopicoId', '');
  };
  const trocarItem = () => form.setValue('subtopicoId', '');

  return (
    <Formulario form={form} aoEnviar={({ subtopicoId }) => aoMover(subtopicoId)}>
      <CampoSelecao nome="frenteId" rotulo="Frente" textoNenhuma="Escolha a frente" opcoes={opcoesDe(arvore, 1, null)} aoMudar={trocarFrente} />
      <CampoSelecao key={`item-${frenteId}`} nome="itemId" rotulo="Item" textoNenhuma="Escolha o item" opcoes={frenteId ? opcoesDe(arvore, 2, frenteId) : []} aoMudar={trocarItem} />
      <CampoSelecao key={`subtopico-${itemId}`} nome="subtopicoId" rotulo="Subtópico" textoNenhuma="Escolha o subtópico" opcoes={itemId ? opcoesDe(arvore, 3, itemId) : []} />
      <div className="flex justify-end gap-2">
        <Botao variante="secundario" onClick={aoCancelar}>
          Cancelar
        </Botao>
        <Botao variante="primario" type="submit" carregando={form.formState.isSubmitting}>
          Mover
        </Botao>
      </div>
    </Formulario>
  );
}

/**
 * "Mover para outro subtópico", compartilhado por Questões e Conteúdos: "Frente", "Item" e "Subtópico" em cascata,
 * lidos do Raio X do concurso (ARVORE-46, ARVORE-51). O servidor confere o destino de novo (ARVORE-47).
 */
export function ModalMover({ aberto, aoMudar, arvore, aoMover }: PropsModalMover) {
  const mover = async (subtopicoId: string) => {
    await aoMover(subtopicoId);
    aoMudar(false);
  };
  return (
    <Modal aberto={aberto} aoMudar={aoMudar} titulo="Mover para outro subtópico">
      <FormularioMover arvore={arvore} aoMover={mover} aoCancelar={() => aoMudar(false)} />
    </Modal>
  );
}
