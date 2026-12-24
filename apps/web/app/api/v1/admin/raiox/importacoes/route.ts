import { AmbienteWeb, ConfirmacaoImportacaoRes, ImportacaoReq, lerAmbiente } from '@kofi/contracts';
import { LIMITE_CORPO_IMPORTACAO_BYTES } from '../../../../../../servidor/importacao/concursos';
import { iniciarImportacaoRaioX } from '../../../../../../servidor/raiox/iniciar-importacao-raiox';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Confirmar a importação do Raio X: cria a importação "Em andamento" e enfileira o job (ARVORE-04, ARVORE-22, ARVORE-27). */
export const POST = rotaAdmin({
  entrada: ImportacaoReq,
  saida: ConfirmacaoImportacaoRes,
  limiteCorpoBytes: LIMITE_CORPO_IMPORTACAO_BYTES,
  executar: ({ sessao, entrada, ip }) =>
    iniciarImportacaoRaioX({ ...entrada, adminId: sessao.usuarioId, ip }, lerAmbiente(AmbienteWeb, process.env).DATABASE_URL),
});
