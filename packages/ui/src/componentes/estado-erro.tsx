import { CircleExclamationPoint } from 'lucide-react';
import { Botao } from './botao.js';

/** Falha ao carregar uma área: o que falhou e "Tentar novamente". O resto da página continua (front-feedback.md §6). */
export function EstadoErro({ oQueFalhou, aoTentarNovamente }: { oQueFalhou: string; aoTentarNovamente: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-cartao border border-borda p-8 text-center">
      <CircleExclamationPoint aria-hidden strokeWidth={1.75} className="size-6 text-perigo" />
      <p className="text-corpo text-texto">{oQueFalhou}</p>
      <Botao variante="secundario" onClick={aoTentarNovamente}>
        Tentar novamente
      </Botao>
    </div>
  );
}
