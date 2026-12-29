'use client';

import { ApostilaExcluidaRes, ExclusaoApostilasRes, type ListaApostilasRes, type NoDoRaioX } from '@kofi/contracts';
import {
  BarraBusca,
  BarraFiltros,
  chaveDoErro,
  type ColunaTabela,
  EstadoVazio,
  MenuAcoes,
  ModalConfirmacao,
  Paginacao,
  Selo,
  TabelaDados,
  useFeedback,
} from '@kofi/ui';
import { SearchX } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryStates } from 'nuqs';
import { useCallback, useState, useTransition } from 'react';
import { apiCliente } from '../../../../cliente/api-cliente';
import { AcoesEmMassa } from '../_em-massa/acoes-em-massa';
import { fraseDosRecusados } from '../_em-massa/use-acao-em-massa';
import { useSelecaoDaPagina } from '../_em-massa/use-selecao-da-pagina';
import { enderecoDaLista, PARAMETROS_LISTA } from './parametros-lista';
import { rotuloDe, STATUS, TRILHAS } from './rotulos';

type Apostila = ListaApostilasRes['linhas'][number];

const VARIANTE_DO_STATUS = { rascunho: 'neutro', publicado: 'sucesso', arquivado: 'aviso' } as const;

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

type PropsLista = {
  lista: ListaApostilasRes;
  /** As frentes do Raio X do concurso, para o filtro "Frente" (ADMIMP-15); sem Raio X, nenhuma. */
  frentes?: { valor: string; rotulo: string }[];
  /** O concurso e o Raio X dele, para marcar linhas, excluir e mover em massa; sem isso, a lista só lista. */
  emMassa?: { concursoId: string; arvore: readonly NoDoRaioX[] };
};

/** A exclusão em massa de apostilas: as lidas por alunos são recusadas (ARVORE-50). */
const EXCLUSAO = {
  caminho: '/api/v1/admin/conteudos/exclusoes',
  esquema: ExclusaoApostilasRes,
  titulo: 'Excluir apostilas',
  pergunta: (quantas: number) => `Excluir as ${quantas} apostilas selecionadas? As já lidas por alunos não serão excluídas.`,
  resumir: (resposta: ExclusaoApostilasRes) => ({
    frases: [`${resposta.excluidas} excluídas.`, ...fraseDosRecusados(resposta.recusados, 'recusadas')],
    recusados: resposta.recusados,
  }),
};

/**
 * A lista de apostilas do concurso: busca, filtros de trilha, status e frente e a página, todos na URL; o
 * servidor filtra, ordena por código e conta (CONTEUDO-16, CONTEUDO-17, ADMIMP-15). Com `emMassa`, as caixas
 * marcam linhas da página visível, com "Mover" e "Excluir"; o menu da linha segue excluindo uma (ARVORE-49 a
 * ARVORE-51).
 */
export function ListaApostilas({ lista, frentes = [], emMassa }: PropsLista) {
  const [carregando, iniciar] = useTransition();
  const [parametros, mudar] = useQueryStates(PARAMETROS_LISTA, { shallow: false, startTransition: iniciar });
  const termo = parametros.q ?? '';
  // A frente que não é do concurso o servidor ignora, e a tela também (ADMIMP-16).
  const frenteValida = frentes.some(({ valor }) => valor === parametros.frente);
  const comFiltros = Boolean(parametros.trilha || parametros.status || frenteValida || termo);
  const [selecionadas, selecionar] = useSelecaoDaPagina(enderecoDaLista('', { ...parametros, pagina: lista.pagina }));
  const selecao = emMassa ? { selecionados: selecionadas, aoMudar: selecionar, rotuloDaLinha: (linha: Apostila) => linha.codigo } : undefined;

  const aoBuscar = useCallback((novo: string) => void mudar({ q: novo || null, pagina: null }), [mudar]);
  const limpar = () => void mudar({ trilha: null, status: null, frente: null, q: null, pagina: null });

  const router = useRouter();
  const feedback = useFeedback();
  const [aExcluir, setAExcluir] = useState<Apostila | null>(null);

  const excluir = async () => {
    if (!aExcluir) return;
    const { id, codigo } = aExcluir;
    try {
      await apiCliente(`/api/v1/admin/conteudos/${id}`, { metodo: 'DELETE', esquema: ApostilaExcluidaRes });
      setAExcluir(null);
      feedback.sucesso('apostila_excluida', { valores: { codigo } });
      router.refresh();
    } catch (erro) {
      setAExcluir(null);
      feedback.erro(chaveDoErro(erro));
    }
  };

  const colunas: ColunaTabela<Apostila>[] = [
    {
      id: 'codigo',
      titulo: 'Código',
      celula: (linha) => (
        <Link href={`/admin/conteudos/${linha.id}`} className="font-semibold text-primaria underline-offset-2 hover:underline">
          <Destacado texto={linha.codigo} termo={termo} />
        </Link>
      ),
    },
    { id: 'titulo', titulo: 'Título', celula: (linha) => <Destacado texto={linha.titulo} termo={termo} /> },
    { id: 'trilha', titulo: 'Trilha', celula: (linha) => rotuloDe(TRILHAS, linha.trilha) },
    { id: 'status', titulo: 'Status', celula: (linha) => <Selo variante={VARIANTE_DO_STATUS[linha.status]}>{rotuloDe(STATUS, linha.status)}</Selo> },
    { id: 'duracao', titulo: 'Duração', celula: (linha) => `${linha.duracaoMin} min` },
    { id: 'versao', titulo: 'Versão', celula: (linha) => String(linha.versao) },
    {
      id: 'acoes',
      titulo: 'Ações',
      celula: (linha) => (
        <MenuAcoes
          rotulo={`Ações de ${linha.codigo}`}
          acoes={[
            { rotulo: 'Editar', aoEscolher: () => router.push(`/admin/conteudos/${linha.id}`) },
            { rotulo: 'Excluir', aoEscolher: () => setAExcluir(linha) },
          ]}
        />
      ),
    },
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
          { nome: 'frente', rotulo: 'Frente', rotuloTodos: 'Todas', opcoes: frentes, valor: frenteValida ? parametros.frente : null, aoMudar: (valor) => void mudar({ frente: valor, pagina: null }) },
        ]}
      />
      {emMassa && (
        <AcoesEmMassa
          {...emMassa}
          selecionadas={selecionadas}
          limpar={() => selecionar(new Set())}
          exclusao={EXCLUSAO}
          caminhoDoMovimento="/api/v1/admin/conteudos/movimentos"
        />
      )}
      <div aria-busy={carregando || undefined} className={carregando ? 'opacity-60' : undefined}>
        {lista.total === 0 && comFiltros ? (
          <EstadoVazio
            icone={SearchX}
            titulo="Nenhuma apostila encontrada"
            frase={termo ? `Nenhuma apostila com "${termo}" nos filtros escolhidos.` : 'Nenhuma apostila com os filtros escolhidos.'}
            acao={{ rotulo: 'Limpar filtros', aoClicar: limpar }}
          />
        ) : (
          <TabelaDados
            rotulo="Apostilas"
            colunas={colunas}
            linhas={lista.linhas}
            chaveDaLinha={(linha) => linha.id}
            textoVazio="Nenhuma apostila neste concurso."
            selecao={selecao}
          />
        )}
      </div>
      <Paginacao
        pagina={lista.pagina}
        totalPaginas={lista.totalPaginas}
        hrefDaPagina={(pagina) => enderecoDaLista('/admin/conteudos', { ...parametros, pagina })}
      />
      {aExcluir && (
        <ModalConfirmacao
          aberto
          aoMudar={(abrir) => !abrir && setAExcluir(null)}
          titulo="Excluir apostila"
          descricao={`Excluir ${aExcluir.codigo}, ${aExcluir.titulo}? A apostila sai do concurso e não volta.`}
          rotuloConfirmar="Excluir"
          aoConfirmar={excluir}
        />
      )}
    </section>
  );
}
