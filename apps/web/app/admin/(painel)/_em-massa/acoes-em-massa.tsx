'use client';

import { MovimentoRes, type NoDoRaioX } from '@kofi/contracts';
import { ModalConfirmacao } from '@kofi/ui';
import { useState } from 'react';
import type { z } from 'zod';
import { BarraEmMassa } from './barra-em-massa';
import { ModalMover } from './modal-mover';
import { ResumoEmMassa } from './resumo-em-massa';
import { fraseDosRecusados, type Resumo, useAcaoEmMassa } from './use-acao-em-massa';

/** A exclusão de uma lista: a rota, a resposta, a pergunta e as frases do resumo. */
type Exclusao<R> = {
  caminho: string;
  esquema: z.ZodType<R>;
  titulo: string;
  pergunta: (quantas: number) => string;
  resumir: (resposta: R) => Resumo;
};

type PropsAcoes<R> = {
  concursoId: string;
  arvore: readonly NoDoRaioX[];
  selecionadas: ReadonlySet<string>;
  /** Zera a seleção depois de uma ação concluída. */
  limpar: () => void;
  exclusao: Exclusao<R>;
  /** A rota do movimento; a resposta é sempre `MovimentoRes`. */
  caminhoDoMovimento: string;
};

/**
 * O resumo da última ação, a barra "N selecionadas" com "Mover" e "Excluir", a confirmação da exclusão e o modal
 * "Mover para outro subtópico", ligados às rotas da lista (ARVORE-42 a ARVORE-46, ARVORE-49 a ARVORE-51).
 */
export function AcoesEmMassa<R>({ concursoId, arvore, selecionadas, limpar, exclusao, caminhoDoMovimento }: PropsAcoes<R>) {
  const [excluindo, setExcluindo] = useState(false);
  const [movendo, setMovendo] = useState(false);
  const { resumo, enviar } = useAcaoEmMassa(limpar);
  const ids = [...selecionadas];

  const excluir = async () => {
    await enviar(exclusao.caminho, { concursoId, ids }, exclusao.esquema, exclusao.resumir);
    setExcluindo(false);
  };
  const mover = (subtopicoId: string) =>
    enviar(caminhoDoMovimento, { concursoId, ids, subtopicoId }, MovimentoRes, (resposta) => ({
      frases: [`${resposta.movidas} movidas.`, ...fraseDosRecusados(resposta.recusados, 'recusadas')],
      recusados: resposta.recusados,
    }));

  return (
    <>
      {resumo && <ResumoEmMassa key={JSON.stringify(resumo)} {...resumo} />}
      <BarraEmMassa selecionadas={selecionadas.size} aoMover={() => setMovendo(true)} aoExcluir={() => setExcluindo(true)} />
      <ModalConfirmacao
        aberto={excluindo}
        aoMudar={setExcluindo}
        titulo={exclusao.titulo}
        descricao={exclusao.pergunta(selecionadas.size)}
        rotuloConfirmar="Excluir"
        aoConfirmar={excluir}
      />
      <ModalMover aberto={movendo} aoMudar={setMovendo} arvore={arvore} aoMover={mover} />
    </>
  );
}
