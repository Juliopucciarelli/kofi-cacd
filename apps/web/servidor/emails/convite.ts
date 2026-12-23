import { formatarDataHora } from '@kofi/core';

export interface ConteudoEmail {
  assunto: string;
  html: string;
  texto: string;
}

/** E-mail do convite de admin (ADMAUTH-17). O link e a data são montados pelo servidor, sem texto do usuário. */
export function emailConvite({ link, expiraEm }: { link: string; expiraEm: Date }): ConteudoEmail {
  const validade = formatarDataHora(expiraEm);
  return {
    assunto: 'Convite para o Admin do Kofi CACD',
    html: [
      '<p>Olá,</p>',
      '<p>Você foi convidado para ser administrador do Kofi CACD.</p>',
      `<p><a href="${link}">Aceitar o convite</a></p>`,
      `<p>O link vale até ${validade} (horário de Brasília) e só pode ser usado uma vez.</p>`,
      '<p>Se você não esperava este convite, ignore este e-mail.</p>',
    ].join('\n'),
    texto: [
      'Olá,',
      '',
      'Você foi convidado para ser administrador do Kofi CACD.',
      '',
      `Aceite o convite neste link: ${link}`,
      '',
      `O link vale até ${validade} (horário de Brasília) e só pode ser usado uma vez.`,
      'Se você não esperava este convite, ignore este e-mail.',
    ].join('\n'),
  };
}
