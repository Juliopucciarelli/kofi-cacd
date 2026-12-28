// @vitest-environment jsdom
import type { PrecosRes } from '@kofi/contracts';
import { ProvedorFeedback } from '@kofi/ui';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { responderFetch } from '../../../../teste/fetch-falso';
import { FormularioPrecos } from './formulario-precos';

afterEach(() => [cleanup(), vi.unstubAllGlobals()]);

const CONCURSO = '01900000-0000-7000-8000-00000000c0de';
const preco = (codigo: PrecosRes['planos'][number]['codigo'], nome: string, precoCentavos: number) => ({ codigo, nome, precoCentavos });
const GRAVADOS: PrecosRes = {
  concurso: { id: CONCURSO, nome: 'CACD' },
  planos: [preco('PASSAPORTE_INICIANTE', 'Passaporte Iniciante Anual', 100_000), preco('PASSAPORTE_AVANCADO', 'Passaporte Avançado Anual', 126_000)],
  descontoPixPontosBase: 0,
};
/** O concurso sem o Passaporte Avançado (PLANOS-11). */
const SEM_AVANCADO: PrecosRes = { ...GRAVADOS, planos: [GRAVADOS.planos[0], { ...preco('PASSAPORTE_AVANCADO', 'Passaporte Avançado Anual', 0), precoCentavos: null }] };

/** Abre o formulário com o aviso da página; `digitar` troca o texto de um campo. */
function abrir(precos: PrecosRes = GRAVADOS) {
  const usuario = userEvent.setup();
  render(
    <>
      <ProvedorFeedback />
      <FormularioPrecos precos={precos} />
    </>,
  );
  const regiao = (nome: string) => screen.getByRole('region', { name: nome });
  const precoDe = (plano: string) => within(regiao(plano)).getByLabelText('Preço cheio') as HTMLInputElement;
  const digitar = async (campo: HTMLElement, texto: string) => {
    await usuario.clear(campo);
    if (texto) await usuario.type(campo, texto);
  };
  const salvar = () => usuario.click(screen.getByRole('button', { name: 'Salvar' }));
  return { regiao, precoDe, digitar, salvar };
}

/** O corpo JSON do único envio ao servidor, esperado até chegar. */
async function corpoEnviado(espiao: ReturnType<typeof responderFetch>): Promise<unknown> {
  await waitFor(() => expect(espiao).toHaveBeenCalledTimes(1));
  return JSON.parse(String(espiao.mock.calls[0]?.[1]?.body));
}

describe('FormularioPrecos', () => {
  it('PLANOS-02 o "Pix: R$ …" de cada Passaporte acompanha o preço e o desconto digitados, antes de salvar', async () => {
    const espiao = responderFetch({});
    const { regiao, precoDe, digitar } = abrir();
    expect(within(regiao('Passaporte Iniciante Anual')).getByText('Pix: R$ 1.000,00')).toBeTruthy();

    await digitar(precoDe('Passaporte Iniciante Anual'), '1078,80');
    await digitar(screen.getByLabelText('Desconto do Pix (%)'), '7,25');

    expect(precoDe('Passaporte Iniciante Anual').value).toBe('R$ 1.078,80');
    expect(within(regiao('Passaporte Iniciante Anual')).getByText('Pix: R$ 1.000,59')).toBeTruthy();
    expect(within(regiao('Passaporte Avançado Anual')).getByText('Pix: R$ 1.168,65')).toBeTruthy();
    expect(espiao).not.toHaveBeenCalled();
  });

  it('PLANOS-04 "Salvar" envia o preço cheio em centavos pelo PUT e mostra "Preços salvos."', async () => {
    const espiao = responderFetch({ ...GRAVADOS, planos: [preco('PASSAPORTE_INICIANTE', 'Passaporte Iniciante Anual', 107_880), GRAVADOS.planos[1]] });
    const { precoDe, digitar, salvar } = abrir();

    await digitar(precoDe('Passaporte Iniciante Anual'), '1078,80');
    await salvar();

    expect(await screen.findByText('Preços salvos.')).toBeTruthy();
    const [url, init] = espiao.mock.calls[0] ?? [];
    expect([url, init?.method, JSON.parse(String(init?.body))]).toEqual(['/api/v1/admin/planos', 'PUT', { concursoId: CONCURSO, precoIniciante: 107_880 }]);
  });

  it('PLANOS-05 "Salvar" envia o desconto do Pix em pontos-base e mostra "Preços salvos."', async () => {
    const espiao = responderFetch({ ...GRAVADOS, descontoPixPontosBase: 725 });
    const { digitar, salvar } = abrir();

    await digitar(screen.getByLabelText('Desconto do Pix (%)'), '7,25');
    await salvar();

    expect(await screen.findByText('Preços salvos.')).toBeTruthy();
    expect(JSON.parse(String(espiao.mock.calls[0]?.[1]?.body))).toEqual({ concursoId: CONCURSO, descontoPixPontosBase: 725 });
  });

  it('PLANOS-07 desconto acima de 50% ou vazio mostra a mensagem no campo e não chama o servidor', async () => {
    const espiao = responderFetch({});
    const { digitar, salvar } = abrir();
    const campo = screen.getByLabelText('Desconto do Pix (%)');

    for (const texto of ['50,01', '']) {
      await digitar(campo, texto);
      await salvar();
      expect(await screen.findByText('Informe um desconto entre 0% e 50%, com até 2 casas decimais.')).toBeTruthy();
      expect(campo.getAttribute('aria-invalid')).toBe('true');
    }
    expect(espiao).not.toHaveBeenCalled();
  });

  it('PLANOS-19 só os campos alterados vão ao servidor; o campo que voltou ao valor gravado fica de fora, e sem alteração nada é enviado', async () => {
    const espiao = responderFetch({ ...GRAVADOS, planos: [GRAVADOS.planos[0], preco('PASSAPORTE_AVANCADO', 'Passaporte Avançado Anual', 130_000)] });
    const { precoDe, digitar, salvar } = abrir();

    await salvar();
    expect(await screen.findByText('Preços salvos.')).toBeTruthy();
    expect(espiao).not.toHaveBeenCalled();

    await digitar(screen.getByLabelText('Desconto do Pix (%)'), '5');
    await digitar(screen.getByLabelText('Desconto do Pix (%)'), '0');
    await digitar(precoDe('Passaporte Avançado Anual'), '1300,00');
    await salvar();

    await waitFor(() => expect(espiao).toHaveBeenCalledTimes(1));
    expect(JSON.parse(String(espiao.mock.calls[0]?.[1]?.body))).toEqual({ concursoId: CONCURSO, precoAvancado: 130_000 });
  });

  it('PLANOS-11 o Passaporte que o concurso não tem aparece vazio e sem Pix, o desconto não gravado mostra 0, e salvar não o envia', async () => {
    const espiao = responderFetch(SEM_AVANCADO);
    const { regiao, precoDe, digitar, salvar } = abrir(SEM_AVANCADO);

    expect([precoDe('Passaporte Avançado Anual').value, (screen.getByLabelText('Desconto do Pix (%)') as HTMLInputElement).value]).toEqual(['', '0 %']);
    expect(within(regiao('Passaporte Avançado Anual')).queryByText(/^Pix:/)).toBeNull();

    await digitar(precoDe('Passaporte Iniciante Anual'), '950,00');
    await salvar();

    expect(await corpoEnviado(espiao)).toEqual({ concursoId: CONCURSO, precoIniciante: 95_000 });
  });

  it('PLANOS-17 o preço digitado no Passaporte vazio vai ao servidor, que cria o plano', async () => {
    const espiao = responderFetch(GRAVADOS);
    const { regiao, precoDe, digitar, salvar } = abrir(SEM_AVANCADO);

    await digitar(precoDe('Passaporte Avançado Anual'), '1260,00');
    expect(within(regiao('Passaporte Avançado Anual')).getByText('Pix: R$ 1.260,00')).toBeTruthy();
    await salvar();

    expect([await corpoEnviado(espiao), await screen.findByText('Preços salvos.')]).toEqual([{ concursoId: CONCURSO, precoAvancado: 126_000 }, expect.anything()]);
  });

  it('PLANOS-06 preço vazio num plano que existe ou acima de R$ 100.000,00 mostra a mensagem no campo e não chama o servidor', async () => {
    const espiao = responderFetch({});
    const { precoDe, digitar, salvar } = abrir();
    const mensagem = 'Informe um preço entre R$ 0,01 e R$ 100.000,00.';

    await digitar(precoDe('Passaporte Iniciante Anual'), '');
    await digitar(precoDe('Passaporte Avançado Anual'), '100000,01');
    await salvar();

    expect(await screen.findAllByText(mensagem)).toHaveLength(2);
    expect([precoDe('Passaporte Iniciante Anual'), precoDe('Passaporte Avançado Anual')].map((campo) => campo.getAttribute('aria-invalid'))).toEqual(['true', 'true']);
    expect(espiao).not.toHaveBeenCalled();
  });
});
