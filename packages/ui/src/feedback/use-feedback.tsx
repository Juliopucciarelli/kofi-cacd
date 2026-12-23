'use client';

import { CircleCheck, CircleExclamationPoint, Info, type LucideIcon, TriangleExclamationPoint, X } from 'lucide-react';
import { toast } from 'sonner';
import { Botao } from '../componentes/botao.js';
import { type ChaveMensagem, type ChaveSucesso, MENSAGENS, type Mensagem, SUCESSOS } from '../mensagens/catalogo.js';

type Canal = 'sucesso' | 'informacao' | 'aviso' | 'erro';
type Acao = { rotulo: string; aoClicar: () => void };

const ICONES: Record<Canal, LucideIcon> = { sucesso: CircleCheck, informacao: Info, aviso: TriangleExclamationPoint, erro: CircleExclamationPoint };
const COR_ICONE: Record<Canal, string> = { sucesso: 'text-sucesso', informacao: 'text-informacao', aviso: 'text-aviso', erro: 'text-perigo' };

// Duração de cada canal (front-feedback.md §2): erro fica até o usuário fechar.
const DURACAO: Record<Canal, number> = { sucesso: 4000, informacao: 4000, aviso: 6000, erro: Number.POSITIVE_INFINITY };
const DURACAO_DESFAZIVEL = 6000;

type Valores = Record<string, string>;

/** Troca cada `{nome}` do texto pelo valor dado; um nome sem valor fica como está. */
function preencher(texto: string, valores: Valores = {}): string {
  return texto.replace(/\{(\w+)\}/g, (marcador, nome: string) => valores[nome] ?? marcador);
}

const CATALOGO: Record<ChaveMensagem | ChaveSucesso, Mensagem> = { ...MENSAGENS, ...SUCESSOS };

function mostrar(canal: Canal, chave: ChaveMensagem | ChaveSucesso, opcoes: { acao?: Acao; duracao?: number; valores?: Valores } = {}) {
  const { titulo, texto: modelo } = CATALOGO[chave];
  const texto = preencher(modelo, opcoes.valores);
  const Icone = ICONES[canal];
  // `id = chave`: a mesma mensagem repetida substitui a visível em vez de empilhar (CASCA-26).
  toast.custom(
    (id) => (
      <div
        role={canal === 'erro' ? 'alert' : 'status'}
        data-canal={canal}
        className="flex w-full items-start gap-3 rounded-cartao border border-borda bg-fundo p-4 text-corpo shadow-flutuante"
      >
        <Icone aria-hidden strokeWidth={1.75} className={`size-5 shrink-0 ${COR_ICONE[canal]}`} />
        <div className="flex-1">
          {titulo && <p className="font-semibold text-texto">{titulo}</p>}
          <p className="text-texto-secundario">{texto}</p>
        </div>
        {opcoes.acao && (
          <Botao
            variante="fantasma"
            onClick={() => {
              opcoes.acao?.aoClicar();
              toast.dismiss(id);
            }}
          >
            {opcoes.acao.rotulo}
          </Botao>
        )}
        {canal === 'erro' && (
          <button type="button" aria-label="Fechar" onClick={() => toast.dismiss(id)} className="flex size-11 shrink-0 items-center justify-center rounded-controle text-texto-secundario hover:bg-fundo-hover">
            <X aria-hidden strokeWidth={1.75} className="size-5" />
          </button>
        )}
      </div>
    ),
    { id: chave, duration: opcoes.duracao ?? DURACAO[canal] },
  );
}

const feedback = {
  sucesso: (chave: ChaveMensagem | ChaveSucesso, opcoes: { valores?: Valores } = {}) => mostrar('sucesso', chave, opcoes),
  informacao: (chave: ChaveMensagem) => mostrar('informacao', chave),
  aviso: (chave: ChaveMensagem) => mostrar('aviso', chave),
  erro: (chave: ChaveMensagem, opcoes: { acao?: Acao } = {}) => mostrar('erro', chave, opcoes),
  desfazivel: (chave: ChaveMensagem, { aoDesfazer }: { aoDesfazer: () => void }) =>
    mostrar('sucesso', chave, { acao: { rotulo: 'Desfazer', aoClicar: aoDesfazer }, duracao: DURACAO_DESFAZIVEL }),
};

/** Único caminho para toasts (front-feedback.md §2). O texto vem sempre do catálogo, pela chave. */
export function useFeedback(): typeof feedback {
  return feedback;
}
