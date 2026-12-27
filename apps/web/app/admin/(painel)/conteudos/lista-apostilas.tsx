'use client';

import type { ListaApostilasRes } from '@kofi/contracts';
import { BarraBusca, BarraFiltros, type ColunaTabela, EstadoVazio, Paginacao, Selo, TabelaDados } from '@kofi/ui';
import { SearchX } from 'lucide-react';
import { useQueryStates } from 'nuqs';
import { useCallback, useTransition } from 'react';
import { enderecoDaLista, PARAMETROS_LISTA } from './parametros-lista';

type Apostila = ListaApostilasRes['linhas'][number];

const TRILHAS = [
  { valor: 'iniciante', rotulo: 'Iniciante' },
  { valor: 'avancado', rotulo: 'Avançada' },
];

const STATUS = [
  { valor: 'rascunho', rotulo: 'Rascunho' },
  { valor: 'publicado', rotulo: 'Publicado' },
  { valor: 'arquivado', rotulo: 'Arquivado' },
];

const VARIANTE_DO_STATUS = { rascunho: 'neutro', publicado: 'sucesso', arquivado: 'aviso' } as const;

const rotuloDe = (opcoes: { valor: string; rotulo: string }[], valor: string) => opcoes.find((opcao) => opcao.valor === valor)?.rotulo ?? valor;

const semAcento = (letra: string) => letra.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** O texto com o trecho buscado marcado, sem diferença de maiúsculas e acentos, como a busca do servidor. */
function Destacado({ texto, termo }: { texto: string; termo: string }) {
  const letras = [...texto];
  const normalizado = letras.map(semAcento);
  const alvo = semAcento(termo);
  if (alvo === '') return texto;
  for (let inicio = 0; inicio < letras.length; inicio += 1) {
    let lido = '';
    for (let fim = inicio; fim < letras.length && lido.length < alvo.length; fim += 1) {
      lido += normalizado[fim];
      if (lido === alvo) {
        return (
          <>
            {letras.slice(0, inicio).join('')}
            <mark className="rounded-controle bg-aviso-suave text-texto">{letras.slice(inicio, fim + 1).join('')}</mark>
            {letras.slice(fim + 1).join('')}
          </>
        );
      }
    }
  }
  return texto;
}

function plural(total: number, comFiltros: boolean): string {
  const base = total === 1 ? '1 apostila' : `${total} apostilas`;
  if (!comFiltros) return `${base}, em ordem de código`;
  return `${base} ${total === 1 ? 'encontrada' : 'encontradas'}, em ordem de código`;
}

/**
 * A lista de apostilas do concurso: busca, filtros de trilha e status e a página, todos na URL; o servidor
 * filtra, ordena por código e conta (CONTEUDO-16, CONTEUDO-17).
 */
export function ListaApostilas({ lista }: { lista: ListaApostilasRes }) {
  const [carregando, iniciar] = useTransition();
  const [parametros, mudar] = useQueryStates(PARAMETROS_LISTA, { shallow: false, startTransition: iniciar });
  const termo = parametros.q ?? '';
  const comFiltros = Boolean(parametros.trilha || parametros.status || termo);

  const aoBuscar = useCallback((novo: string) => void mudar({ q: novo || null, pagina: null }), [mudar]);
  const limpar = () => void mudar({ trilha: null, status: null, q: null, pagina: null });

  const colunas: ColunaTabela<Apostila>[] = [
    { id: 'codigo', titulo: 'Código', celula: (linha) => <Destacado texto={linha.codigo} termo={termo} /> },
    { id: 'titulo', titulo: 'Título', celula: (linha) => <Destacado texto={linha.titulo} termo={termo} /> },
    { id: 'trilha', titulo: 'Trilha', celula: (linha) => rotuloDe(TRILHAS, linha.trilha) },
    { id: 'status', titulo: 'Status', celula: (linha) => <Selo variante={VARIANTE_DO_STATUS[linha.status]}>{rotuloDe(STATUS, linha.status)}</Selo> },
    { id: 'duracao', titulo: 'Duração', celula: (linha) => `${linha.duracaoMin} min` },
    { id: 'versao', titulo: 'Versão', celula: (linha) => String(linha.versao) },
  ];

  return (
    <section aria-labelledby="titulo-apostilas" className="flex flex-col gap-4">
      <h2 id="titulo-apostilas" className="text-secao font-semibold text-texto">
        Apostilas
      </h2>
      <BarraBusca
        rotulo="Buscar apostilas"
        placeholder="Código ou trecho do título"
        valor={termo}
        aoBuscar={aoBuscar}
        resultado={lista.total > 0 || comFiltros ? plural(lista.total, comFiltros) : undefined}
      />
      <BarraFiltros
        aoLimpar={limpar}
        filtros={[
          { nome: 'trilha', rotulo: 'Trilha', rotuloTodos: 'Todas', opcoes: TRILHAS, valor: parametros.trilha, aoMudar: (valor) => void mudar({ trilha: valor as typeof parametros.trilha, pagina: null }) },
          { nome: 'status', rotulo: 'Status', rotuloTodos: 'Todos', opcoes: STATUS, valor: parametros.status, aoMudar: (valor) => void mudar({ status: valor as typeof parametros.status, pagina: null }) },
        ]}
      />
      <div aria-busy={carregando || undefined} className={carregando ? 'opacity-60' : undefined}>
        {lista.total === 0 && comFiltros ? (
          <EstadoVazio
            icone={SearchX}
            titulo="Nenhuma apostila encontrada"
            frase={termo ? `Nenhuma apostila com "${termo}" nos filtros escolhidos.` : 'Nenhuma apostila com os filtros escolhidos.'}
            acao={{ rotulo: 'Limpar filtros', aoClicar: limpar }}
          />
        ) : (
          <TabelaDados rotulo="Apostilas" colunas={colunas} linhas={lista.linhas} chaveDaLinha={(linha) => linha.id} textoVazio="Nenhuma apostila neste concurso." />
        )}
      </div>
      <Paginacao
        pagina={lista.pagina}
        totalPaginas={lista.totalPaginas}
        hrefDaPagina={(pagina) => enderecoDaLista('/admin/conteudos', { ...parametros, pagina })}
      />
    </section>
  );
}
