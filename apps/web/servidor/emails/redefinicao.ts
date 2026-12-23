import { type ConteudoEmail, montarEmail } from './montar-email';

/** E-mail com o link de redefinição de senha do Admin (ADMAUTH-25). */
export function emailRedefinicao({ link }: { link: string }): ConteudoEmail {
  return montarEmail({
    assunto: 'Redefinir sua senha do Admin do Kofi CACD',
    antes: ['Recebemos um pedido para redefinir a sua senha do Admin do Kofi CACD.'],
    rotuloLink: 'Redefinir a senha',
    link,
    depois: ['O link vale por 1 hora e só pode ser usado uma vez.', 'Se você não pediu, ignore este e-mail: sua senha continua a mesma.'],
  });
}
