'use client';

import { Botao, type ColunaTabela, Painel, TabelaDados } from '@kofi/ui';
import { useMemo, useState } from 'react';
import type { LinhaDaTela } from '../../../../servidor/admins/listar-auditoria';

function Valores({ titulo, json }: { titulo: string; json: string | null }) {
  return (
    <section className="flex flex-col gap-2 px-3">
      <h3 className="text-corpo font-semibold text-texto">{titulo}</h3>
      {json ? (
        <pre className="overflow-x-auto rounded-controle bg-fundo-sutil p-3 text-meta text-texto-leitura">{json}</pre>
      ) : (
        <p className="text-corpo text-texto-apagado">Sem valores.</p>
      )}
    </section>
  );
}

/** Linhas da auditoria; "Ver detalhes" abre o painel com antes e depois (ADMAUTH-43 a ADMAUTH-45). */
export function TabelaAuditoria({ linhas }: { linhas: LinhaDaTela[] }) {
  const [aberta, setAberta] = useState<LinhaDaTela | null>(null);

  const colunas = useMemo<ColunaTabela<LinhaDaTela>[]>(
    () => [
      { id: 'data', titulo: 'Data e hora', celula: (linha) => linha.data },
      {
        id: 'ator',
        titulo: 'Quem fez',
        celula: (linha) =>
          linha.ator ? (
            <span className="flex flex-col">
              <span>{linha.ator.nome}</span>
              <span className="text-meta text-texto-apagado">{linha.ator.email}</span>
            </span>
          ) : (
            'Sistema'
          ),
      },
      { id: 'acao', titulo: 'Ação', celula: (linha) => linha.acao },
      { id: 'alvo', titulo: 'Alvo', celula: (linha) => linha.alvo },
      {
        id: 'detalhes',
        titulo: 'Detalhes',
        celula: (linha) => (
          <Botao variante="fantasma" aria-label={`Ver detalhes: ${linha.acao}, ${linha.data}`} onClick={() => setAberta(linha)}>
            Ver detalhes
          </Botao>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <TabelaDados
        rotulo="Auditoria"
        colunas={colunas}
        linhas={linhas}
        chaveDaLinha={(linha) => linha.id}
        textoVazio="Nenhuma ação registrada ainda."
      />
      <Painel aberto={aberta !== null} aoMudar={(abrir) => !abrir && setAberta(null)} titulo={aberta?.acao ?? ''} rotuloFechar="Fechar" lado="direita">
        {aberta && (
          <>
            <p className="px-3 text-corpo text-texto-secundario">
              {aberta.data} · {aberta.alvo}
            </p>
            <Valores titulo="Antes" json={aberta.antes} />
            <Valores titulo="Depois" json={aberta.depois} />
          </>
        )}
      </Painel>
    </>
  );
}
