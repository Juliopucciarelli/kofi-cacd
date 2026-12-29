// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProvedorDados } from '../../../cliente/provedor-dados';
import { envioFeito, responderFetch } from '../../../teste/fetch-falso';
import { BotaoUpgrade } from './botao-upgrade';

const INICIANTE = { codigo: 'PASSAPORTE_INICIANTE', precoCentavos: 100000, precoPixCentavos: 90000 };
const AVANCADO = { codigo: 'PASSAPORTE_AVANCADO', precoCentavos: 126000, precoPixCentavos: 113400 };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function abrirModal() {
  const usuario = userEvent.setup();
  render(
    <ProvedorDados>
      <BotaoUpgrade />
    </ProvedorDados>,
  );
  await usuario.click(screen.getByRole('button', { name: 'Upgrade' }));
  return usuario;
}

/** Texto de cada item da lista do cartão, sem os espaços repetidos que o JSX deixa. */
function itensDoCartao(cartao: HTMLElement) {
  return within(cartao)
    .getAllByRole('listitem')
    .map((item) => item.textContent?.replace(/\s+/g, ' ').trim());
}

describe('botão "Upgrade" e modal de destravamento', () => {
  it('CHECKOUT-09 usar "Upgrade" abre o modal com o título e os Passaportes lidos do servidor na abertura', async () => {
    const espiao = responderFetch({ passaportes: [INICIANTE, AVANCADO], avisoUpgradeProporcional: false });
    await abrirModal();

    const modal = screen.getByRole('dialog');
    expect(within(modal).getByRole('heading', { level: 2 }).textContent).toBe('Passaportes Anuais (Pacotes Completos)');
    expect(await within(modal).findByRole('article', { name: 'Passaporte Iniciante' })).toBeTruthy();
    expect(envioFeito(espiao)).toEqual(['/api/v1/destravamento/aberturas', 'POST', { pontoBloqueio: 'cabecalho_upgrade' }]);
    expect(modal.textContent).not.toContain('Você também pode destravar qualquer produto individualmente dentro de cada aba');
  });

  it('CHECKOUT-10 sem Passaporte, mostra os 2 cartões com os textos e os botões da captura', async () => {
    responderFetch({ passaportes: [INICIANTE, AVANCADO], avisoUpgradeProporcional: false });
    await abrirModal();

    const iniciante = await screen.findByRole('article', { name: 'Passaporte Iniciante' });
    const avancado = screen.getByRole('article', { name: 'Passaporte Avançado' });
    expect(within(iniciante).getByText('Base completa + Bônus gratuitos')).toBeTruthy();
    expect(within(iniciante).getByRole('heading', { level: 3 }).textContent).toBe('Passaporte Iniciante');
    expect(itensDoCartao(iniciante)).toEqual([
      '✓ 720 Apostilas completas (>20.000 págs. · Trilhas Iniciante e Avançada liberadas juntas)',
      '✓ Banco de 16.306 Questões Comentadas',
      '✓ Laboratório Diário dos 3 Idiomas (ING, ESP, FR) e Literatura com IA',
      '✓ Radar de Atualidades Semanal + Apostilas em atualização contínua',
      '✓ Meu Caderno e Caderno de Erros ilimitados',
      '✓ Bônus grátis: 360 Baralhos de Flashcards (6.480 cartões) + Ciclo anual dos 17 Simulados Iniciantes',
    ]);
    expect(within(iniciante).getByText('Bônus grátis:').tagName).toBe('B');
    expect(within(iniciante).getByRole('button', { name: 'Assinar Passaporte Iniciante →' })).toBeTruthy();
    expect(within(avancado).getByText('1ª e 2ª Fases completas')).toBeTruthy();
    expect(within(avancado).getByRole('heading', { level: 3 }).textContent).toBe('Passaporte Avançado');
    expect(itensDoCartao(avancado)).toEqual([
      '✓ Tudo do Passaporte Iniciante incluído',
      '✓ Ciclo anual completo dos 17 Simulados Avançados (lançados de 21 em 21 dias)',
      '✓ Treinamento e Banca de Discursivas de 2ª Fase com IA (447 questões oficiais 2011–2026)',
    ]);
    expect(within(avancado).getByRole('button', { name: 'Assinar Passaporte Avançado →' })).toBeTruthy();
  });

  it('CHECKOUT-11 com o Iniciante, mostra só o Avançado, pelo preço cheio, e o aviso do upgrade', async () => {
    responderFetch({ passaportes: [AVANCADO], avisoUpgradeProporcional: true });
    await abrirModal();

    expect(await screen.findByRole('article', { name: 'Passaporte Avançado' })).toBeTruthy();
    expect(screen.queryByRole('article', { name: 'Passaporte Iniciante' })).toBeNull();
    expect(screen.getByText('O upgrade com desconto proporcional aos dias restantes chega em breve.')).toBeTruthy();
    expect(screen.getByText('ou R$ 1.260,00 no cartão, em até 12x')).toBeTruthy();
  });

  it('CHECKOUT-12 com desconto no Pix, cada cartão mostra o Pix em destaque e o cartão abaixo', async () => {
    responderFetch({ passaportes: [AVANCADO], avisoUpgradeProporcional: false });
    await abrirModal();

    const cartao = await screen.findByRole('article', { name: 'Passaporte Avançado' });
    expect(within(cartao).getByText('R$ 1.134,00 no Pix')).toBeTruthy();
    expect(within(cartao).getByText('ou R$ 1.260,00 no cartão, em até 12x')).toBeTruthy();
    expect(screen.queryByText('O upgrade com desconto proporcional aos dias restantes chega em breve.')).toBeNull();
  });

  it('CHECKOUT-13 sem desconto no Pix, cada cartão mostra um só valor', async () => {
    responderFetch({ passaportes: [{ ...AVANCADO, precoPixCentavos: 126000 }], avisoUpgradeProporcional: false });
    await abrirModal();

    const cartao = await screen.findByRole('article', { name: 'Passaporte Avançado' });
    expect(within(cartao).getByText('R$ 1.260,00 no Pix ou no cartão, em até 12x')).toBeTruthy();
    expect(within(cartao).queryByText(/no cartão, em até 12x$/, { selector: 'p.text-meta' })).toBeNull();
  });

  it('CHECKOUT-15 sem Passaporte à venda, mostra "Os planos deste concurso ainda não estão à venda." e nenhum cartão', async () => {
    responderFetch({ passaportes: [], avisoUpgradeProporcional: false });
    await abrirModal();

    expect(await screen.findByText('Os planos deste concurso ainda não estão à venda.')).toBeTruthy();
    expect(screen.queryByRole('article')).toBeNull();
  });

  it('CHECKOUT-20 mostra o esqueleto enquanto os planos carregam', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})));
    await abrirModal();

    expect(screen.getByRole('status', { name: 'Carregando planos' })).toBeTruthy();
    expect(screen.queryByRole('article')).toBeNull();
  });

  it('CHECKOUT-20 quando a leitura falha, mostra o EstadoErro e "Tentar novamente" lê os planos de novo', async () => {
    const espiao = vi
      .fn<(url: string, init: RequestInit) => Promise<Response>>()
      .mockResolvedValueOnce(Response.json({ erro: { codigo: 'erro_interno', mensagem: 'x' } }, { status: 500 }))
      .mockResolvedValueOnce(Response.json({ passaportes: [INICIANTE], avisoUpgradeProporcional: false }));
    vi.stubGlobal('fetch', espiao);
    const usuario = await abrirModal();

    expect(await screen.findByText('Não foi possível carregar os planos.')).toBeTruthy();
    await usuario.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByRole('article', { name: 'Passaporte Iniciante' })).toBeTruthy();
    expect(espiao).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('Não foi possível carregar os planos.')).toBeNull();
  });

  it('CHECKOUT-21 Esc e o X fecham o modal; os cartões ficam lado a lado só a partir de md', async () => {
    responderFetch({ passaportes: [INICIANTE, AVANCADO], avisoUpgradeProporcional: false });
    const usuario = await abrirModal();

    const cartao = await screen.findByRole('article', { name: 'Passaporte Iniciante' });
    expect(cartao.parentElement?.className.split(' ')).toEqual(['grid', 'gap-4', 'md:grid-cols-2']);
    await usuario.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await usuario.click(screen.getByRole('button', { name: 'Upgrade' }));
    await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fechar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
