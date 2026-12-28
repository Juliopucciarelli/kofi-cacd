import { z } from 'zod';
import { ArquivoRecusadoRes, CONTAGENS_DA_PREVIA, PreviaRecusada } from './importacao.js';

/** Um arquivo .md do envio: o nome e o texto, já decodificado como UTF-8 pelo navegador (CONTEUDO-01). */
const ArquivoMd = z.object({ nome: z.string().min(1).max(260), conteudo: z.string() });

/**
 * Prévia e confirmação da importação de apostilas recebem o mesmo corpo: o concurso e os arquivos. A
 * lista vazia passa aqui e é recusada pela regra do envio (CONTEUDO-07).
 */
export const ImportacaoApostilasReq = z.object({ concursoId: z.uuid(), arquivos: z.array(ArquivoMd) });

export type ImportacaoApostilasReq = z.infer<typeof ImportacaoApostilasReq>;

/** A prévia: o envio inteiro recusado com o motivo (CONTEUDO-07), ou o resumo do que mudaria, sem gravar (CONTEUDO-01). */
export const PreviaImportacaoApostilasRes = z.discriminatedUnion('tipo', [
  PreviaRecusada,
  z.object({
    tipo: z.literal('previa'),
    ...CONTAGENS_DA_PREVIA,
    porTrilha: z.object({ iniciante: z.number().int(), avancado: z.number().int() }),
    recusadas: z.array(ArquivoRecusadoRes),
  }),
]);

export type PreviaImportacaoApostilasRes = z.infer<typeof PreviaImportacaoApostilasRes>;

export const TrilhaApostila = z.enum(['iniciante', 'avancado']);

export const StatusApostila = z.enum(['rascunho', 'publicado', 'arquivado']);

/** A lista do Admin: o concurso, a página e os filtros, todos juntos (CONTEUDO-16, CONTEUDO-17). */
export const ListaApostilasReq = z.object({
  concursoId: z.uuid(),
  pagina: z.coerce.number().int().min(1).optional(),
  trilha: TrilhaApostila.optional(),
  status: StatusApostila.optional(),
  /** A frente (assunto de nível 1) do concurso; outra é ignorada (ADMIMP-15, ADMIMP-16). */
  frente: z.uuid().optional(),
  q: z.string().trim().min(2).max(100).optional(),
});

export type ListaApostilasReq = z.infer<typeof ListaApostilasReq>;

/** A busca da autossugestão do subtópico: o concurso, a frente (ou todas) e o texto digitado (ADMIMP-11). */
export const BuscaSubtopicosReq = z.object({
  concursoId: z.uuid(),
  frenteId: z.uuid().optional(),
  q: z.string().trim().max(100).optional(),
});

export type BuscaSubtopicosReq = z.infer<typeof BuscaSubtopicosReq>;

/** Até 20 subtópicos, em ordem de código, com a frente de cada um (ADMIMP-11, ADMIMP-13). */
export const SubtopicosRes = z.object({
  itens: z.array(z.object({ id: z.uuid(), codigo: z.string(), nome: z.string(), frenteId: z.uuid() })),
});

export type SubtopicosRes = z.infer<typeof SubtopicosRes>;

const ApostilaResumoRes = z.object({
  id: z.uuid(),
  codigo: z.string(),
  titulo: z.string(),
  trilha: TrilhaApostila,
  status: StatusApostila,
  duracaoMin: z.number().int(),
  versao: z.number().int(),
});

/** Uma página da lista, em ordem de código, com o total que os filtros acham (CONTEUDO-16, CONTEUDO-17). */
export const ListaApostilasRes = z.object({
  linhas: z.array(ApostilaResumoRes),
  pagina: z.number().int(),
  totalPaginas: z.number().int(),
  total: z.number().int(),
});

export type ListaApostilasRes = z.infer<typeof ListaApostilasRes>;

const Markdown = z.string().min(1, { message: 'Cole o Markdown da apostila.' });

/** A criação manual: o subtópico, a trilha e o Markdown; código, título e duração saem como na importação (CONTEUDO-18). */
export const CriarApostilaReq = z.object({
  concursoId: z.uuid(),
  subtopicoId: z.uuid({ message: 'Escolha o subtópico.' }),
  trilha: TrilhaApostila,
  corpoMd: Markdown,
});

export type CriarApostilaReq = z.infer<typeof CriarApostilaReq>;

/** A edição: título, duração, status e Markdown; subtópico, trilha e código não mudam (CONTEUDO-19). */
export const EditarApostilaReq = z.object({
  // Sem limite de tamanho (Q18).
  titulo: z.string().trim().min(1, { message: 'Informe o título.' }),
  duracaoMin: z.number({ message: 'Informe a duração em minutos.' }).int({ message: 'Use um número inteiro de minutos.' }).min(5, { message: 'Use de 5 a 999 minutos.' }).max(999, { message: 'Use de 5 a 999 minutos.' }),
  status: StatusApostila,
  corpoMd: Markdown,
});

export type EditarApostilaReq = z.infer<typeof EditarApostilaReq>;

/** Uma apostila inteira, para o Admin (CONTEUDO-18, CONTEUDO-19). */
export const ApostilaRes = ApostilaResumoRes.extend({
  concursoId: z.uuid(),
  corpoMd: z.string(),
  subtopico: z.object({ codigo: z.string(), nome: z.string() }),
});

export type ApostilaRes = z.infer<typeof ApostilaRes>;

/** A exclusão feita (CONTEUDO-20). */
export const ApostilaExcluidaRes = z.object({ id: z.uuid() });
