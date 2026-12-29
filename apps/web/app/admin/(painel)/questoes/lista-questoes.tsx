'use client';

import { ExclusaoQuestoesRes, type ListaQuestoesRes, MovimentoRes, type NoDoRaioX } from '@kofi/contracts';
import { BarraBusca, BarraFiltros, type ColunaTabela, EstadoVazio, ModalConfirmacao, Paginacao, Selo, TabelaDados } from '@kofi/ui';
import { SearchX } from 'lucide-react';
import { useQueryStates } from 'nuqs';
import { useCallback, useState, useTransition } from 'react';
import { BarraEmMassa } from '../_em-massa/barra-em-massa';
import { ModalMover } from '../_em-massa/modal-mover';
import { ResumoEmMassa } from '../_em-massa/resumo-em-massa';
import { fraseDosRecusados, useAcaoEmMassa } from '../_em-massa/use-acao-em-massa';
import { useSelecaoDaPagina } from '../_em-massa/use-selecao-da-pagina';
import { enderecoDaListaQuestoes, PARAMETROS_LISTA_QUESTOES } from './parametros-lista';

type Questao = ListaQuestoesRes['linhas'][number];

const TIPOS = [
  { valor: 'certo_errado', rotulo: 'Certo/errado' },
  { valor: 'multipla_escolha', rotulo: 'Múltipla escolha' },
  { valor: 'discursiva', rotulo: 'Discursiva' },
] as const;

const SITUACOES = [
  { valor: 'ativa', rotulo: 'Ativa' },
  { valor: 'inativa', rotulo: 'Inativa' },
] as const;

const rotuloDoTipo = (tipo: Questao['tipo']) => TIPOS.find(({ valor }) => valor === tipo)?.rotulo ?? tipo;

const COLUNAS: ColunaTabela<Questao>[] = [
  { id: 'codigo', titulo: 'Código', celula: (linha) => <span className="font-semibold">{linha.codigo}</span> },
  { id: 'tipo', titulo: 'Tipo', celula: (linha) => rotuloDoTipo(linha.tipo) },
  { id: 'subtopico', titulo: 'Subtópico principal', celula: (linha) => linha.subtopico ?? '—' },
  { id: 'ano', titulo: 'Ano', celula: (linha) => (linha.ano === null ? '—' : String(linha.ano)) },
  { id: 'situacao', titulo: 'Situação', celula: (linha) => <Selo variante={linha.ativa ? 'sucesso' : 'neutro'}>{linha.ativa ? 'Ativa' : 'Inativa'}</Selo> },
];

function resumoDaBusca(total: number, comFiltros: boolean): string {
  const base = total === 1 ? '1 questão' : `${total} questões`;
  return comFiltros ? `${base} ${total === 1 ? 'encontrada' : 'encontradas'}, em ordem de código` : `${base}, em ordem de código`;
}

type PropsLista = {
  concursoId: string;
  lista: ListaQuestoesRes;
  /** As frentes do Raio X do concurso, para o filtro "Frente". */
  frentes?: { valor: string; rotulo: string }[];
  /** O Raio X do concurso, para o modal "Mover". */
  arvore?: readonly NoDoRaioX[];
};

/**
 * A lista de questões do concurso: busca, filtros de frente, tipo e situação e a página, todos na URL; o servidor
 * filtra, ordena por código e conta (ARVORE-40, ARVORE-41). As caixas marcam linhas da página visível, e com
 * alguma marcada aparecem "Mover" e "Excluir" (ARVORE-42). "Excluir" confirma antes; o servidor apaga as sem uso
 * e desativa as em uso, e a página mostra o resumo (ARVORE-43, ARVORE-44). "Mover" abre o modal do subtópico de
 * destino e mostra "N movidas." (ARVORE-46).
 */
export function ListaQuestoes({ concursoId, lista, frentes = [], arvore = [] }: PropsLista) {
  const [carregando, iniciar] = useTransition();
  const [parametros, mudar] = useQueryStates(PARAMETROS_LISTA_QUESTOES, { shallow: false, startTransition: iniciar });
  const termo = parametros.q ?? '';
  const frenteValida = frentes.some(({ valor }) => valor === parametros.frente);
  const comFiltros = Boolean(parametros.tipo || parametros.situacao || frenteValida || termo);
  const [selecionadas, selecionar] = useSelecaoDaPagina(enderecoDaListaQuestoes('', { ...parametros, pagina: lista.pagina }));

  const aoBuscar = useCallback((novo: string) => void mudar({ q: novo || null, pagina: null }), [mudar]);
  const limpar = () => void mudar({ frente: null, tipo: null, situacao: null, q: null, pagina: null });

  const [excluindo, setExcluindo] = useState(false);
  const { resumo, enviar } = useAcaoEmMassa(() => selecionar(new Set()));
  const excluir = async () => {
    await enviar('/api/v1/admin/questoes/exclusoes', { concursoId, ids: [...selecionadas] }, ExclusaoQuestoesRes, (resposta) => ({
      frases: [`${resposta.apagadas} apagadas.`, `${resposta.desativadas} desativadas.`, ...fraseDosRecusados(resposta.recusados, 'recusadas')],
      recusados: resposta.recusados,
    }));
    setExcluindo(false);
  };
  const [movendo, setMovendo] = useState(false);
  const mover = (subtopicoId: string) =>
    enviar('/api/v1/admin/questoes/movimentos', { concursoId, ids: [...selecionadas], subtopicoId }, MovimentoRes, (resposta) => ({
      frases: [`${resposta.movidas} movidas.`, ...fraseDosRecusados(resposta.recusados, 'recusadas')],
      recusados: resposta.recusados,
    }));

  return (
    <section aria-labelledby="titulo-questoes" className="flex flex-col gap-4">
      <h2 id="titulo-questoes" className="text-secao font-semibold text-texto">
        Questões
      </h2>
      <BarraBusca
        rotulo="Buscar questões"
        placeholder="Código ou trecho do enunciado"
        valor={termo}
        aoBuscar={aoBuscar}
        resultado={lista.total > 0 || comFiltros ? resumoDaBusca(lista.total, comFiltros) : undefined}
      />
      <BarraFiltros
        aoLimpar={limpar}
        filtros={[
          { nome: 'frente', rotulo: 'Frente', rotuloTodos: 'Todas', opcoes: frentes, valor: frenteValida ? parametros.frente : null, aoMudar: (valor) => void mudar({ frente: valor, pagina: null }) },
          { nome: 'tipo', rotulo: 'Tipo', rotuloTodos: 'Todos', opcoes: [...TIPOS], valor: parametros.tipo, aoMudar: (valor) => void mudar({ tipo: valor as typeof parametros.tipo, pagina: null }) },
          {
            nome: 'situacao',
            rotulo: 'Situação',
            rotuloTodos: 'Todas',
            opcoes: [...SITUACOES],
            valor: parametros.situacao,
            aoMudar: (valor) => void mudar({ situacao: valor as typeof parametros.situacao, pagina: null }),
          },
        ]}
      />
      {resumo && <ResumoEmMassa key={JSON.stringify(resumo)} {...resumo} />}
      <BarraEmMassa selecionadas={selecionadas.size} aoMover={() => setMovendo(true)} aoExcluir={() => setExcluindo(true)} />
      <div aria-busy={carregando || undefined} className={carregando ? 'opacity-60' : undefined}>
        {lista.total === 0 && comFiltros ? (
          <EstadoVazio
            icone={SearchX}
            titulo="Nenhuma questão encontrada"
            frase={termo ? `Nenhuma questão com "${termo}" nos filtros escolhidos.` : 'Nenhuma questão com os filtros escolhidos.'}
            acao={{ rotulo: 'Limpar filtros', aoClicar: limpar }}
          />
        ) : (
          <TabelaDados
            rotulo="Questões"
            colunas={COLUNAS}
            linhas={lista.linhas}
            chaveDaLinha={(linha) => linha.id}
            textoVazio="Nenhuma questão neste concurso."
            selecao={{ selecionados: selecionadas, aoMudar: selecionar, rotuloDaLinha: (linha) => linha.codigo }}
          />
        )}
      </div>
      <Paginacao pagina={lista.pagina} totalPaginas={lista.totalPaginas} hrefDaPagina={(pagina) => enderecoDaListaQuestoes('/admin/questoes', { ...parametros, pagina })} />
      <ModalConfirmacao
        aberto={excluindo}
        aoMudar={setExcluindo}
        titulo="Excluir questões"
        descricao={`Excluir as ${selecionadas.size} questões selecionadas? As que algum aluno já usou ficam inativas; as outras são apagadas.`}
        rotuloConfirmar="Excluir"
        aoConfirmar={excluir}
      />
      <ModalMover aberto={movendo} aoMudar={setMovendo} arvore={arvore} aoMover={mover} />
    </section>
  );
}
