import type { OfertaRes } from '@kofi/contracts';
import { textoDoPrecoNoCartao } from '@kofi/core';
import { Botao } from '@kofi/ui';
import { TEXTOS_PASSAPORTE } from './textos';

type Ofertado = OfertaRes['passaportes'][number];

/**
 * Um cartão de Passaporte como em captures/passaportes-cartoes.png: kicker, nome, preço vindo do servidor,
 * lista e botão. O Iniciante tem a borda e o botão em destaque; o Avançado, o botão secundário (CHECKOUT-10).
 */
export function CartaoPassaporte({ passaporte, destaque, aoAssinar }: { passaporte: Ofertado; destaque: boolean; aoAssinar?: () => void }) {
  const textos = TEXTOS_PASSAPORTE[passaporte.codigo];
  const preco = textoDoPrecoNoCartao(passaporte);
  return (
    <article
      aria-label={textos.nome}
      className={`flex flex-col gap-3 rounded-cartao bg-fundo p-5 ${destaque ? 'border-2 border-primaria' : 'border border-borda'}`}
    >
      <p className="text-meta font-semibold uppercase tracking-wider text-primaria">{textos.kicker}</p>
      <h3 className="font-serifada text-secao font-semibold text-texto">{textos.nome}</h3>
      <div>
        <p className="font-serifada text-cartao font-bold text-texto">{preco.destaque}</p>
        {preco.complemento && <p className="text-meta text-texto-secundario">{preco.complemento}</p>}
      </div>
      <ul className="flex flex-col gap-1.5 text-corpo text-texto-secundario">
        {textos.linhas.map((linha) => (
          <li key={linha.texto}>
            ✓ {linha.negrito && <b>{linha.negrito}</b>}
            {linha.texto}
          </li>
        ))}
      </ul>
      <Botao variante={destaque ? 'primario' : 'secundario'} className="mt-auto w-full" onClick={aoAssinar}>
        {textos.botao}
      </Botao>
    </article>
  );
}
