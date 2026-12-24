import { AmbienteWeb, ConfirmacaoImportacaoArvoreRes, ImportacaoArvoreReq, lerAmbiente } from '@kofi/contracts';
import { iniciarImportacaoArvore } from '../../../../../../servidor/assuntos/iniciar-importacao-arvore';
import { LIMITE_CORPO_IMPORTACAO_BYTES } from '../../../../../../servidor/assuntos/previa-importacao-arvore';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Confirmar a importação da árvore: cria a importação "Em andamento" e enfileira o job (ARVORE-04, ARVORE-22, ARVORE-27). */
export const POST = rotaAdmin({
  entrada: ImportacaoArvoreReq,
  saida: ConfirmacaoImportacaoArvoreRes,
  limiteCorpoBytes: LIMITE_CORPO_IMPORTACAO_BYTES,
  executar: ({ sessao, entrada, ip }) =>
    iniciarImportacaoArvore({ ...entrada, adminId: sessao.usuarioId, ip }, lerAmbiente(AmbienteWeb, process.env).DATABASE_URL),
});
