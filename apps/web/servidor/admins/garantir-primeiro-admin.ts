import { type AmbienteWeb, PrimeiroAdmin } from '@kofi/contracts';
import { comLockDosAdmins, criarAdmin, existeAdmin, existeUsuarioComEmail, registrarAuditoria } from '@kofi/db';
import { capturarErro } from '@kofi/integracoes';
import { hashSenha } from '../auth/senha';
import { logger } from '../log';

type VariaveisPrimeiroAdmin = Partial<Pick<AmbienteWeb, 'ADMIN_EMAIL' | 'ADMIN_SENHA' | 'ADMIN_NOME'>>;
type Resultado = 'criado' | 'ja_existe' | 'sem_variaveis' | 'invalido' | 'falhou';

/** Motivo de não criar, para o log; nunca leva a senha nem o e-mail (ADMAUTH-37, ADMAUTH-46). */
function avisarNaoCriado(motivo: string): 'invalido' {
  logger.warn({ motivo }, 'primeiro admin não criado');
  return 'invalido';
}

/**
 * Cria o primeiro admin a partir de ADMIN_EMAIL, ADMIN_SENHA e ADMIN_NOME quando ainda não há nenhum
 * (ADMAUTH-35, ADMAUTH-36). Roda com o lock dos admins, então duas instâncias criam um só (ADMAUTH-38).
 * Nunca lança: a subida do web segue em qualquer caso (ADMAUTH-37, ADMAUTH-39).
 */
export async function garantirPrimeiroAdmin(variaveis: VariaveisPrimeiroAdmin): Promise<Resultado> {
  if (!variaveis.ADMIN_EMAIL || !variaveis.ADMIN_SENHA) return 'sem_variaveis';
  try {
    return await comLockDosAdmins(async (tx) => {
      if (await existeAdmin(tx)) return 'ja_existe';
      const lido = PrimeiroAdmin.safeParse({ email: variaveis.ADMIN_EMAIL, senha: variaveis.ADMIN_SENHA, nome: variaveis.ADMIN_NOME });
      if (!lido.success) return avisarNaoCriado(lido.error.issues.map((problema) => `${problema.path.join('.')}: ${problema.message}`).join('; '));
      const { email, senha, nome } = lido.data;
      if (await existeUsuarioComEmail(tx, email)) return avisarNaoCriado('ADMIN_EMAIL já é de um aluno');
      const usuarioId = await criarAdmin(tx, { email, nome, hashSenha: await hashSenha(senha) });
      await registrarAuditoria(tx, {
        atorId: null,
        acao: 'admin.criado_por_ambiente',
        entidade: 'usuarios',
        entidadeId: usuarioId,
        antes: null,
        depois: { email, nome, ativo: true },
        ip: null,
      });
      logger.info({ usuarioId }, 'primeiro admin criado');
      return 'criado';
    });
  } catch (erro) {
    capturarErro(erro, { etapa: 'primeiro_admin' });
    logger.error({ motivo: 'erro ao criar o primeiro admin' }, 'primeiro admin não criado');
    return 'falhou';
  }
}
