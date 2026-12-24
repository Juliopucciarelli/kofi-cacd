import { AmbienteWeb, ConfirmacaoImportacaoRaioXRes, ImportacaoRaioXReq, lerAmbiente } from '@kofi/contracts';
import { iniciarImportacaoRaioX } from '../../../../../../servidor/raiox/iniciar-importacao-raiox';
import { LIMITE_CORPO_IMPORTACAO_BYTES } from '../../../../../../servidor/raiox/previa-importacao-raiox';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Confirmar a importação do Raio X: cria a importação "Em andamento" e enfileira o job (ARVORE-04, ARVORE-22, ARVORE-27). */
export const POST = rotaAdmin({
  entrada: ImportacaoRaioXReq,
  saida: ConfirmacaoImportacaoRaioXRes,
  limiteCorpoBytes: LIMITE_CORPO_IMPORTACAO_BYTES,
  executar: ({ sessao, entrada, ip }) =>
    iniciarImportacaoRaioX({ ...entrada, adminId: sessao.usuarioId, ip }, lerAmbiente(AmbienteWeb, process.env).DATABASE_URL),
});
