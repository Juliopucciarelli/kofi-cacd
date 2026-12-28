import { formatarDataHora, LINHAS_POR_PAGINA_AUDITORIA, rotuloDaAcao } from '@kofi/core';
import { type LinhaAuditoria, listarAuditoria } from '@kofi/db';

export type LinhaDaTela = {
  id: string;
  data: string;
  ator: { nome: string; email: string } | null;
  acao: string;
  alvo: string;
  /** JSON formatado, ou null quando a ação não tem esse lado. */
  antes: string | null;
  depois: string | null;
};

export type PaginaAuditoria = { linhas: LinhaDaTela[]; pagina: number; totalPaginas: number };

/** O `?pagina=` da URL; qualquer coisa que não seja inteiro positivo vale 1. */
function lerPagina(valor: string | undefined): number {
  const pagina = Number(valor);
  return Number.isInteger(pagina) && pagina >= 1 ? pagina : 1;
}

// As ações de admin gravam o e-mail do admin ou do convite afetado em `depois` ou `antes` (N4); as de
// apostila, o código dela (CONTEUDO-23); as de preço, o código do plano (PLANOS-08).
function alvoDe(linha: LinhaAuditoria): string {
  for (const campo of ['email', 'codigo']) {
    for (const lado of [linha.depois, linha.antes]) {
      if (lado && typeof lado === 'object' && !Array.isArray(lado) && typeof lado[campo] === 'string') return lado[campo];
    }
  }
  return linha.entidade;
}

const formatarJson = (valor: unknown): string | null => (valor == null ? null : JSON.stringify(valor, null, 2));

/**
 * Uma página da auditoria para a tela: a mais nova primeiro, 50 por página, data em Brasília, a ação em
 * português e o alvo (ADMAUTH-43, ADMAUTH-44). Página além da última mostra a última.
 */
export async function listarAuditoriaDaTela(paginaPedida: string | undefined): Promise<PaginaAuditoria> {
  const porPagina = LINHAS_POR_PAGINA_AUDITORIA;
  const pedida = lerPagina(paginaPedida);
  const primeira = await listarAuditoria({ pagina: pedida, porPagina });
  const totalPaginas = Math.max(1, Math.ceil(primeira.total / porPagina));
  const pagina = Math.min(pedida, totalPaginas);
  const { linhas } = pagina === pedida ? primeira : await listarAuditoria({ pagina, porPagina });
  return {
    linhas: linhas.map((linha) => ({
      id: linha.id,
      data: formatarDataHora(linha.criadoEm),
      ator: linha.ator,
      acao: rotuloDaAcao(linha.acao),
      alvo: alvoDe(linha),
      antes: formatarJson(linha.antes),
      depois: formatarJson(linha.depois),
    })),
    pagina,
    totalPaginas,
  };
}
