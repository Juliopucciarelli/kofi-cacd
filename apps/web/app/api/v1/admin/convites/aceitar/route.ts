import { AceitarConviteReq, ConviteAceitoRes } from '@kofi/contracts';
import { aceitarConvite } from '../../../../../../servidor/admins/aceitar-convite';
import { rotaPublica } from '../../../../../../servidor/rotas/rota';

/** Aceitar o convite: rota pública, com o token no corpo (ADMAUTH-20, ADMAUTH-23, ADMAUTH-48). */
export const POST = rotaPublica({
  entrada: AceitarConviteReq,
  saida: ConviteAceitoRes,
  executar: ({ entrada, ip }) => aceitarConvite({ token: entrada.token, nome: entrada.nome, senha: entrada.senha, ip }),
});
