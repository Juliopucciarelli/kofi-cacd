import type { OfertaRes, PontoBloqueioModal } from '@kofi/contracts';
import { ErroDominio, montarOferta, mostrarUpgrade, passaporteAtivo } from '@kofi/core';
import { lerConcursoEscolhido, lerPassaportesAVenda, listarLicencasAtivas } from '@kofi/db';
import { capturarErro } from '@kofi/integracoes';
import { registrarEvento } from '../eventos/registrar-evento';

interface Abertura {
  usuarioId: string;
  pontoBloqueio: PontoBloqueioModal;
  agora?: Date;
}

/**
 * Uma abertura do modal de destravamento: grava o evento com o ponto de bloqueio (uma linha por abertura; a
 * falha dele não impede o modal) e devolve os Passaportes que o aluno ainda não tem no concurso escolhido,
 * com os preços lidos agora (CHECKOUT-09 a CHECKOUT-19). O concurso vem só da conta do aluno (CHECKOUT-17).
 */
export async function abrirModalDestravamento({ usuarioId, pontoBloqueio, agora = new Date() }: Abertura): Promise<OfertaRes> {
  const concursoId = await lerConcursoEscolhido(usuarioId);
  if (!concursoId) throw new ErroDominio('nao_encontrado');
  await registrarEvento('modal_destravamento_aberto', { usuarioId, concursoId, pontoBloqueio });
  const [licencas, aVenda] = await Promise.all([listarLicencasAtivas(usuarioId, concursoId, agora), lerPassaportesAVenda(concursoId)]);
  return montarOferta({
    ativo: passaporteAtivo(licencas.produtos),
    planos: aVenda?.planos ?? [],
    descontoPontosBase: aVenda?.descontoPixPontosBase ?? 0,
  });
}

/**
 * Se o cabeçalho mostra o botão "Upgrade": sem Passaporte ou com o Iniciante no concurso escolhido (CHECKOUT-07,
 * CHECKOUT-08). Uma falha de leitura esconde o botão e vai ao Sentry, sem derrubar a página do aluno.
 */
export async function lerBotaoUpgrade(usuarioId: string, concursoId: string, agora = new Date()): Promise<boolean> {
  try {
    const licencas = await listarLicencasAtivas(usuarioId, concursoId, agora);
    return mostrarUpgrade(passaporteAtivo(licencas.produtos));
  } catch (erro) {
    capturarErro(erro, { contexto: 'botao_upgrade' });
    return false;
  }
}
