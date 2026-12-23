import { Aviso, mensagemDoErro } from '@kofi/ui';

/** O erro de um envio das telas de acesso, acima do formulário, com o texto do catálogo (front-feedback.md). */
export function AvisoDoErro({ erro }: { erro: unknown }) {
  return (
    <Aviso tipo="perigo" titulo={mensagemDoErro(erro).texto}>
      {null}
    </Aviso>
  );
}
