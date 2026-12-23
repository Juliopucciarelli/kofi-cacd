import type { ItemNavegacao, RecursoTopo } from '@kofi/ui';
import {
  Bell,
  BellRing,
  BookOpen,
  CalendarDays,
  CalendarOff,
  ChartLine,
  CircleQuestionMark,
  FileLock,
  FileText,
  Gauge,
  History,
  House,
  Landmark,
  Languages,
  Layers,
  ListChecks,
  ListTree,
  Newspaper,
  NotebookPen,
  PenLine,
  ScanSearch,
  Search,
  Settings,
  ShieldCheck,
  Ticket,
  Timer,
  Users,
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

/** Menu lateral do Admin, na ordem de CASCA-17, com as rotas das pastas do roteiro §4. */
export const ITENS_ADMIN = [
  { chave: 'admin-admins', rotulo: 'Administradores', rota: '/admin/admins', icone: ShieldCheck },
  // "Auditoria" logo abaixo de "Administradores" (REQ-015 Q12).
  { chave: 'admin-auditoria', rotulo: 'Auditoria', rota: '/admin/auditoria', icone: History },
  { chave: 'admin-concursos', rotulo: 'Concursos', rota: '/admin/concursos', icone: Landmark },
  { chave: 'admin-assuntos', rotulo: 'Árvore de Assuntos', rota: '/admin/assuntos', icone: ListTree },
  { chave: 'admin-questoes', rotulo: 'Questões', rota: '/admin/questoes', icone: ListChecks },
  { chave: 'admin-conteudos', rotulo: 'Conteúdos', rota: '/admin/conteudos', icone: BookOpen },
  { chave: 'admin-atualidades', rotulo: 'Atualidades', rota: '/admin/atualidades', icone: Newspaper },
  { chave: 'admin-simulados', rotulo: 'Simulados', rota: '/admin/simulados', icone: Timer },
  { chave: 'admin-alertas', rotulo: 'Alertas', rota: '/admin/alertas', icone: BellRing },
  { chave: 'admin-alunos', rotulo: 'Alunos', rota: '/admin/alunos', icone: Users },
  { chave: 'admin-lgpd', rotulo: 'Pedidos LGPD', rota: '/admin/lgpd', icone: FileLock },
  { chave: 'admin-planos', rotulo: 'Planos e Vouchers', rota: '/admin/planos', icone: Ticket },
  { chave: 'admin-nps', rotulo: 'NPS', rota: '/admin/nps', icone: Gauge },
  { chave: 'admin-metricas', rotulo: 'Métricas', rota: '/admin/metricas', icone: ChartLine },
  { chave: 'admin-configuracoes', rotulo: 'Configurações', rota: '/admin/configuracoes', icone: Settings },
  { chave: 'admin-editais', rotulo: 'Bancas e Editais', rota: '/admin/editais', icone: FileText },
  { chave: 'admin-feriados', rotulo: 'Feriados', rota: '/admin/feriados', icone: CalendarOff },
] as const satisfies readonly ItemNavegacao[];

/** Recursos da barra superior. Ficam escondidos até a feature de cada um entrar em DISPONIVEIS. */
export const RECURSOS_TOPO = [
  { chave: 'busca', rotulo: 'Buscar', icone: Search },
  { chave: 'sineta', rotulo: 'Notificações', icone: Bell },
  { chave: 'ajuda', rotulo: 'Ajuda', icone: CircleQuestionMark },
] as const satisfies readonly RecursoTopo[];

export type ChaveNavegacao =
  | (typeof ITENS_ALUNO)[number]['chave']
  | (typeof ITENS_ADMIN)[number]['chave']
  | (typeof RECURSOS_TOPO)[number]['chave'];
