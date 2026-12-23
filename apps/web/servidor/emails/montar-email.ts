export interface ConteudoEmail {
  assunto: string;
  html: string;
  texto: string;
}

/**
 * E-mail curto com um link de ação, em HTML e em texto. Os parágrafos e o link vêm do servidor, sem texto
 * digitado por usuário, então não há o que escapar.
 */
export function montarEmail(dados: { assunto: string; antes: string[]; rotuloLink: string; link: string; depois: string[] }): ConteudoEmail {
  return {
    assunto: dados.assunto,
    html: [
      '<p>Olá,</p>',
      ...dados.antes.map((paragrafo) => `<p>${paragrafo}</p>`),
      `<p><a href="${dados.link}">${dados.rotuloLink}</a></p>`,
      ...dados.depois.map((paragrafo) => `<p>${paragrafo}</p>`),
    ].join('\n'),
    texto: ['Olá,', '', ...dados.antes, '', `${dados.rotuloLink}: ${dados.link}`, '', ...dados.depois].join('\n'),
  };
}
