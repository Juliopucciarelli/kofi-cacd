import { formatarDataHora } from '@kofi/core';
import { type ConteudoEmail, montarEmail } from './montar-email';

/** E-mail do convite de admin (ADMAUTH-17). */
export function emailConvite({ link, expiraEm }: { link: string; expiraEm: Date }): ConteudoEmail {
  return montarEmail({
    assunto: 'Convite para o Admin do Kofi CACD',
    antes: ['Você foi convidado para ser administrador do Kofi CACD.'],
    rotuloLink: 'Aceitar o convite',
    link,
    depois: [
      `O link vale até ${formatarDataHora(expiraEm)} (horário de Brasília) e só pode ser usado uma vez.`,
      'Se você não esperava este convite, ignore este e-mail.',
    ],
  });
}
