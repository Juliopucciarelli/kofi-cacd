import { AmbienteWeb, ConfirmacaoImportacaoRes, ImportacaoApostilasReq, lerAmbiente } from '@kofi/contracts';
import { iniciarImportacaoApostilas } from '../../../../../../servidor/conteudos/iniciar-importacao-apostilas';
import { LIMITE_CORPO_IMPORTACAO_BYTES } from '../../../../../../servidor/importacao/concursos';
import { rotaAdmin } from '../../../../../../servidor/rotas/rota';

/** Confirmar a importação de apostilas: cria a importação "Em andamento" e enfileira o job (CONTEUDO-02, CONTEUDO-08). */
export const POST = rotaAdmin({
  entrada: ImportacaoApostilasReq,
  saida: ConfirmacaoImportacaoRes,
  limiteCorpoBytes: LIMITE_CORPO_IMPORTACAO_BYTES,
  executar: ({ sessao, entrada, ip }) =>
    iniciarImportacaoApostilas({ ...entrada, adminId: sessao.usuarioId, ip }, lerAmbiente(AmbienteWeb, process.env).DATABASE_URL),
});
