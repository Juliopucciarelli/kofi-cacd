'use client';

import { ExclusaoRaioXRes, type NoDoRaioX } from '@kofi/contracts';
import { Botao, chaveDoErro, ModalConfirmacao, useFeedback } from '@kofi/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { apiCliente } from '../../../../cliente/api-cliente';
import { ResumoEmMassa } from '../_em-massa/resumo-em-massa';

type PropsColuna = {
  titulo: string;
  nos: NoDoRaioX[];
  escolhido?: string | null;
  aoEscolher?: (id: string) => void;
  marcados: ReadonlySet<string>;
  aoMarcar: (id: string, marcado: boolean) => void;
  /** Texto da coluna sem nós: nenhum pai escolhido, ou pai sem filhos. */
  textoVazio: string;
};

/** Uma coluna: cada nó com a caixa de marcar e o código e o nome; no subtópico, as questões e as apostilas (ARVORE-33). */
function Coluna({ titulo, nos, escolhido, aoEscolher, marcados, aoMarcar, textoVazio }: PropsColuna) {
  const idTitulo = `coluna-${titulo.toLowerCase()}`;
  return (
    <section aria-labelledby={idTitulo} className="flex min-w-0 flex-col rounded-cartao border border-borda">
      <h3 id={idTitulo} className="border-b border-borda bg-fundo-sutil px-4 py-3 text-meta font-semibold text-texto-secundario">
        {titulo}
      </h3>
      {nos.length === 0 ? (
        <p className="px-4 py-6 text-corpo text-texto-secundario">{textoVazio}</p>
      ) : (
        <ul className="flex flex-col">
          {nos.map((no) => (
            <li key={no.id} className={`flex items-center gap-3 border-b border-borda px-4 last:border-b-0 ${escolhido === no.id ? 'bg-fundo-hover' : ''}`}>
              <input
                type="checkbox"
                aria-label={`Marcar ${no.codigo}`}
                checked={marcados.has(no.id)}
                onChange={(evento) => {
                  aoMarcar(no.id, evento.target.checked);
                  // Marcar uma frente ou um item também o escolhe, para os filhos aparecerem ao lado (Q15).
                  if (evento.target.checked) aoEscolher?.(no.id);
                }}
                className="size-5 shrink-0 accent-primaria"
              />
              {aoEscolher ? (
                <button type="button" aria-pressed={escolhido === no.id} onClick={() => aoEscolher(no.id)} className="flex min-w-0 flex-1 flex-col py-2 text-left">
                  <span className="font-semibold text-texto">{no.codigo}</span>
                  <span className="text-corpo text-texto-secundario">{no.nome}</span>
                </button>
              ) : (
                <div className="flex min-w-0 flex-1 flex-col py-2">
                  <span className="font-semibold text-texto">{no.codigo}</span>
                  <span className="text-corpo text-texto-secundario">{no.nome}</span>
                  <span className="text-meta text-texto-secundario">
                    {no.questoes} {no.questoes === 1 ? 'questão' : 'questões'} · {no.apostilas} {no.apostilas === 1 ? 'apostila' : 'apostilas'}
                  </span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type PropsColunas = { concursoId: string; arvore: NoDoRaioX[] };

/**
 * O Raio X do concurso em três colunas: escolher a frente mostra os itens, escolher o item mostra os subtópicos
 * (ARVORE-32, ARVORE-33). Os nós marcados em qualquer coluna saem juntos por "Excluir selecionados", depois da
 * confirmação; o servidor recusa os que algo prende e a página mostra o resumo (ARVORE-35, ARVORE-36).
 */
export function ColunasRaioX({ concursoId, arvore }: PropsColunas) {
  const router = useRouter();
  const feedback = useFeedback();
  const [frente, setFrente] = useState<string | null>(null);
  const [item, setItem] = useState<string | null>(null);
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [confirmando, setConfirmando] = useState(false);
  const [resumo, setResumo] = useState<ExclusaoRaioXRes | null>(null);

  if (arvore.length === 0) return <p className="text-corpo text-texto-secundario">Nenhum Raio X neste concurso.</p>;

  // A frente ou o item escolhido que saiu numa exclusão deixa de valer.
  const existe = (id: string | null) => id !== null && arvore.some((no) => no.id === id);
  const frenteAtual = existe(frente) ? frente : null;
  const itemAtual = frenteAtual && existe(item) ? item : null;
  const filhos = (paiId: string | null) => (paiId === null ? [] : arvore.filter((no) => no.paiId === paiId));

  const marcar = (id: string, marcado: boolean) =>
    setMarcados((atuais) => {
      const novos = new Set(atuais);
      if (marcado) novos.add(id);
      else novos.delete(id);
      return novos;
    });

  const excluir = async () => {
    try {
      const resultado = await apiCliente('/api/v1/admin/raiox/exclusoes', { metodo: 'POST', corpo: { concursoId, ids: [...marcados] }, esquema: ExclusaoRaioXRes });
      setResumo(resultado);
      setMarcados(new Set());
      router.refresh();
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
    } finally {
      setConfirmando(false);
    }
  };

  return (
    <section aria-label="Raio X em colunas" className="flex flex-col gap-4">
      {resumo && (
        <ResumoEmMassa
          key={JSON.stringify(resumo)}
          frases={[`${resumo.excluidos} excluídos.`, ...(resumo.recusados.length > 0 ? [`${resumo.recusados.length} recusados.`] : [])]}
          recusados={resumo.recusados}
        />
      )}
      <div className="flex items-center justify-end">
        <Botao variante="secundario" disabled={marcados.size === 0} onClick={() => setConfirmando(true)}>
          Excluir selecionados
        </Botao>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Coluna
          titulo="Frentes"
          nos={arvore.filter((no) => no.nivel === 1)}
          escolhido={frenteAtual}
          aoEscolher={(id) => {
            setFrente(id);
            setItem(null);
          }}
          marcados={marcados}
          aoMarcar={marcar}
          textoVazio="Nenhuma frente."
        />
        <Coluna
          titulo="Itens"
          nos={filhos(frenteAtual)}
          escolhido={itemAtual}
          aoEscolher={setItem}
          marcados={marcados}
          aoMarcar={marcar}
          textoVazio={frenteAtual ? 'Nenhum item nesta frente.' : 'Escolha uma frente.'}
        />
        <Coluna titulo="Subtópicos" nos={filhos(itemAtual)} marcados={marcados} aoMarcar={marcar} textoVazio={itemAtual ? 'Nenhum subtópico neste item.' : 'Escolha um item.'} />
      </div>
      <ModalConfirmacao
        aberto={confirmando}
        aoMudar={setConfirmando}
        titulo="Excluir do Raio X"
        descricao={`Excluir os ${marcados.size} itens selecionados do Raio X? Os que têm itens abaixo, questões, apostilas ou dados ligados não serão excluídos.`}
        rotuloConfirmar="Excluir"
        aoConfirmar={excluir}
      />
    </section>
  );
}
