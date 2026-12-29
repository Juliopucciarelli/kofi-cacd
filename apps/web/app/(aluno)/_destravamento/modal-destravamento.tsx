'use client';

import { OfertaRes, type PontoBloqueioModal } from '@kofi/contracts';
import { EstadoErro, Modal } from '@kofi/ui';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { apiCliente } from '../../../cliente/api-cliente';
import { CartaoPassaporte } from './cartao-passaporte';
import { PassoAceite } from './passo-aceite';
import { AVISO_UPGRADE, FALHA_PLANOS, SEM_PLANOS, TEXTOS_ACEITE, TEXTOS_PASSAPORTE, TITULO_MODAL } from './textos';

/**
 * Abre o modal de destravamento: cada abertura chama `POST /api/v1/destravamento/aberturas`, que grava o evento
 * e devolve os Passaportes lidos agora (CHECKOUT-14, CHECKOUT-18). Quem abre o modal (o "Upgrade" e, depois,
 * as telas de item trancado) usa `abrir` e passa o resto ao `ModalDestravamento`.
 */
export function useModalDestravamento(pontoBloqueio: PontoBloqueioModal) {
  const [aberto, setAberto] = useState(false);
  const abertura = useMutation({
    mutationFn: () => apiCliente('/api/v1/destravamento/aberturas', { metodo: 'POST', corpo: { pontoBloqueio }, esquema: OfertaRes }),
  });
  const abrir = () => {
    setAberto(true);
    abertura.mutate();
  };
  return { aberto, abrir, aoMudar: setAberto, abertura };
}

type PropsModal = Omit<ReturnType<typeof useModalDestravamento>, 'abrir'>;

function Esqueleto() {
  return (
    <div role="status" aria-label="Carregando planos" className="grid gap-4 md:grid-cols-2">
      <div className="h-80 animate-pulse rounded-cartao bg-fundo-hover" />
      <div className="h-80 animate-pulse rounded-cartao bg-fundo-hover" />
    </div>
  );
}

type Ofertado = OfertaRes['passaportes'][number];

function Oferta({ oferta, aoAssinar }: { oferta: OfertaRes; aoAssinar: (passaporte: Ofertado) => void }) {
  if (oferta.passaportes.length === 0) return <p className="text-corpo text-texto-secundario">{SEM_PLANOS}</p>;
  return (
    <>
      {oferta.avisoUpgradeProporcional && <p className="text-corpo text-texto-secundario">{AVISO_UPGRADE}</p>}
      {/* Lado a lado a partir de md; abaixo, um embaixo do outro, e o modal rola (CHECKOUT-21). */}
      <div className="grid gap-4 md:grid-cols-2">
        {oferta.passaportes.map((passaporte, indice) => (
          <CartaoPassaporte key={passaporte.codigo} passaporte={passaporte} destaque={indice === 0} aoAssinar={() => aoAssinar(passaporte)} />
        ))}
      </div>
    </>
  );
}

/**
 * O modal com os Passaportes que o aluno ainda não tem (captures/passaportes-cartoes.png, CHECKOUT-09 a CHECKOUT-21).
 * "Assinar" troca o conteúdo pelo passo de aceite no mesmo modal (CHECKOUT-22); fechar volta aos cartões.
 */
export function ModalDestravamento({ aberto, aoMudar, abertura }: PropsModal) {
  const [escolhido, setEscolhido] = useState<Ofertado | null>(null);
  const mudar = (novo: boolean) => {
    if (!novo) setEscolhido(null);
    aoMudar(novo);
  };
  if (escolhido) {
    const textos = TEXTOS_PASSAPORTE[escolhido.codigo];
    return (
      <Modal aberto={aberto} aoMudar={mudar} titulo={textos.nomeAnual} sobretitulo={TEXTOS_ACEITE.sobretitulo} tamanho="lg">
        <PassoAceite passaporte={escolhido} aoContinuarExplorando={() => mudar(false)} />
      </Modal>
    );
  }
  return (
    <Modal aberto={aberto} aoMudar={mudar} titulo={TITULO_MODAL} tamanho="lg">
      {abertura.isPending && <Esqueleto />}
      {abertura.isError && <EstadoErro oQueFalhou={FALHA_PLANOS} aoTentarNovamente={() => abertura.mutate()} />}
      {abertura.data && <Oferta oferta={abertura.data} aoAssinar={setEscolhido} />}
    </Modal>
  );
}
