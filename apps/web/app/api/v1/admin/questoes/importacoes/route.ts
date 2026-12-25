import { AmbienteWeb, ConfirmacaoImportacaoRes, ImportacaoReq, lerAmbiente } from '@kofi/contracts';
import { LIMITE_CORPO_IMPORTACAO_BYTES } from '../../../../../../servidor/importacao/concursos';
import { iniciarImportacaoQuestoes } from '../../../../../../servidor/questoes/iniciar-importacao-questoes';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Confirmar a importação de questões: cria a importação "Em andamento" e enfileira o job (IMPQ-04, IMPQ-22). */
export const POST = rotaAdmin({
  entrada: ImportacaoReq,
  saida: ConfirmacaoImportacaoRes,
  limiteCorpoBytes: LIMITE_CORPO_IMPORTACAO_BYTES,
  executar: ({ sessao, entrada, ip }) =>
    iniciarImportacaoQuestoes({ ...entrada, adminId: sessao.usuarioId, ip }, lerAmbiente(AmbienteWeb, process.env).DATABASE_URL),
});
