'use client';

import type { OfertaRes } from '@kofi/contracts';
import { textoDoPrecoEmLinha } from '@kofi/core';
import { Botao } from '@kofi/ui';
import { useId, useState } from 'react';
import { TEXTOS_ACEITE } from './textos';

type Ofertado = OfertaRes['passaportes'][number];

/** Um link do aceite: abre o documento numa aba nova, sem tirar o aluno do modal (CHECKOUT-22). */
function LinkDocumento({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="text-primaria underline">
      {children}
    </a>
  );
}

/**
 * O passo de aceite, no mesmo modal dos cartões (captures/aceite-desmarcado.png e aceite-marcado.png). Nada é
 * gravado nem cobrado: "Prosseguir para pagamento →" fica sempre desabilitado até a 011b (CHECKOUT-23, CHECKOUT-25).
 */
export function PassoAceite({ passaporte, aoContinuarExplorando }: { passaporte: Ofertado; aoContinuarExplorando: () => void }) {
  const [aceito, setAceito] = useState(false);
  const idAceite = useId();
  const idEmBreve = useId();
  return (
    <div className="flex flex-col gap-4">
      <p className="text-corpo text-texto-secundario">{textoDoPrecoEmLinha(passaporte)}</p>
      <ul className="flex flex-col gap-1 rounded-cartao border border-borda bg-fundo-sutil p-4 text-corpo text-texto">
        {TEXTOS_ACEITE.linhas.map((linha) => (
          <li key={linha}>✓ {linha}</li>
        ))}
      </ul>
      <div className="flex items-start gap-3">
        <input
          id={idAceite}
          type="checkbox"
          checked={aceito}
          onChange={(evento) => setAceito(evento.target.checked)}
          className="mt-1 size-5 shrink-0 accent-primaria"
        />
        <label htmlFor={idAceite} className="text-corpo text-texto-secundario">
          Li e aceito os <LinkDocumento href="/termos">Termos de Uso</LinkDocumento>, a{' '}
          <LinkDocumento href="/privacidade">Política de Privacidade</LinkDocumento> e a{' '}
          <LinkDocumento href="/reembolso">Política de Reembolso</LinkDocumento>
          {TEXTOS_ACEITE.ciente}
        </label>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap justify-end gap-3">
          <Botao variante="secundario" onClick={aoContinuarExplorando}>
            {TEXTOS_ACEITE.continuar}
          </Botao>
          {/* Desabilitado com o aceite marcado ou não: o pagamento chega na 011b (Q7). */}
          <Botao variante="primario" disabled aria-describedby={idEmBreve}>
            {TEXTOS_ACEITE.prosseguir}
          </Botao>
        </div>
        <p id={idEmBreve} className="text-right text-meta text-texto-secundario">
          {TEXTOS_ACEITE.emBreve}
        </p>
      </div>
    </div>
  );
}
