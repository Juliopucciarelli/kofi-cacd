import type { ItemNavegacao, RecursoTopo } from '@kofi/ui';
import {
  Bell,
  CalendarDays,
  CircleQuestionMark,
  House,
  Languages,
  Layers,
  ListChecks,
  Newspaper,
  NotebookPen,
  PenLine,
  ScanSearch,
  Search,
  Timer,
} from 'lucide-react';

/** Menu lateral do aluno, na ordem de CASCA-07. Os de plano Free levam `gratis` (CASCA-09). */
export const ITENS_ALUNO = [
  { chave: 'inicio', rotulo: 'Tela Inicial', rota: '/inicio', icone: House },
  { chave: 'raio-x', rotulo: 'Raio-X do Edital', rota: '/raio-x', icone: ScanSearch, gratis: true },
  { chave: 'cronograma', rotulo: 'Cronograma', rota: '/cronograma', icone: CalendarDays, gratis: true },
  { chave: 'questoes', rotulo: 'Questões', rota: '/questoes', icone: ListChecks },
  { chave: 'simulados', rotulo: 'Simulados', rota: '/simulados', icone: Timer },
  { chave: 'flashcards', rotulo: 'Flashcards', rota: '/flashcards', icone: Layers },
  { chave: 'idiomas', rotulo: 'Idiomas & Lit IA', rota: '/idiomas', icone: Languages },
  { chave: 'discursivas', rotulo: 'Discursivas IA', rota: '/discursivas', icone: PenLine },
  { chave: 'atualidades', rotulo: 'Atualidades', rota: '/atualidades', icone: Newspaper },
  { chave: 'caderno', rotulo: 'Meu Caderno', rota: '/caderno', icone: NotebookPen, gratis: true },
] as const satisfies readonly ItemNavegacao[];

/** Recursos da barra superior. Ficam escondidos até a feature de cada um entrar em DISPONIVEIS. */
export const RECURSOS_TOPO = [
  { chave: 'busca', rotulo: 'Buscar', icone: Search },
  { chave: 'sineta', rotulo: 'Notificações', icone: Bell },
  { chave: 'ajuda', rotulo: 'Ajuda', icone: CircleQuestionMark },
] as const satisfies readonly RecursoTopo[];

export type ChaveNavegacao = (typeof ITENS_ALUNO)[number]['chave'] | (typeof RECURSOS_TOPO)[number]['chave'];
