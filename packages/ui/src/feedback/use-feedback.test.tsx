// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MENSAGENS } from '../mensagens/catalogo';
import { ProvedorFeedback } from './provedor-feedback';
import { useFeedback } from './use-feedback';

let feedback: ReturnType<typeof useFeedback>;

beforeEach(() => {
  // O sonner fecha o toast num requestAnimationFrame: o relógio falso precisa cobrir ele também.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'requestAnimationFrame', 'cancelAnimationFrame'] });
  render(<ProvedorFeedback />);
  feedback = renderHook(() => useFeedback()).result.current;
});

afterEach(() => {
  act(() => {
    toast.dismiss();
    vi.runAllTimers();
  });
  cleanup();
  vi.useRealTimers();
});

/** Mostra um toast e deixa o sonner montá-lo (ele agenda a entrada para o próximo tique). */
function mostrar(chamar: () => void) {
  act(chamar);
  passar(10);
}

/** Depois de fechar: o sonner marca o toast num quadro e o desmonta 200 ms depois, já fora do primeiro act. */
function esperarFechar() {
  passar(50);
  passar(500);
}

/** Avança o relógio dentro do React. */
function passar(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

const visiveis = () => [...document.querySelectorAll('[data-sonner-toast][data-visible="true"]')];
const comTexto = (texto: string) => screen.queryAllByText(texto);

describe('useFeedback', () => {
  it.each([
    ['sucesso', 4000],
    ['informacao', 4000],
    ['aviso', 6000],
  ] as const)('CASCA-23 feedback.%s mostra o texto do catálogo com role="status" e fecha depois de %i ms', (canal, duracao) => {
    mostrar(() => feedback[canal]('sem_permissao'));
    const toastNaTela = screen.getByRole('status');
    expect(toastNaTela.textContent).toContain(MENSAGENS.sem_permissao.texto);
    passar(duracao - 500);
    expect(comTexto(MENSAGENS.sem_permissao.texto)).toHaveLength(1);
    passar(1500);
    expect(comTexto(MENSAGENS.sem_permissao.texto)).toHaveLength(0);
  });

  it('CASCA-24 feedback.erro tem role="alert" e fica até o usuário fechar', () => {
    mostrar(() => feedback.erro('falha_rede'));
    const alerta = screen.getByRole('alert');
    expect(alerta.textContent).toContain('Sem conexão');
    expect(alerta.textContent).toContain('Verifique sua internet e tente novamente.');
    passar(60_000);
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    esperarFechar();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('CASCA-25 com 3 toasts visíveis, um novo não passa de 3 visíveis', () => {
    mostrar(() => {
      feedback.erro('sem_permissao');
      feedback.erro('entrada_invalida');
      feedback.erro('limite_excedido');
    });
    passar(500);
    expect(visiveis()).toHaveLength(3);
    mostrar(() => feedback.erro('erro_interno'));
    passar(500);
    expect(visiveis()).toHaveLength(3);
    expect(visiveis().some((item) => item.textContent?.includes(MENSAGENS.erro_interno.texto))).toBe(true);
  });

  it('CASCA-26 a mesma chave mostrada de novo fica num toast só', () => {
    mostrar(() => feedback.erro('limite_excedido'));
    mostrar(() => feedback.erro('limite_excedido'));
    passar(500);
    expect(comTexto(MENSAGENS.limite_excedido.texto)).toHaveLength(1);
  });

  it('CASCA-27 "Desfazer" roda aoDesfazer uma vez e fecha o toast', () => {
    const aoDesfazer = vi.fn();
    mostrar(() => feedback.desfazivel('entrada_invalida', { aoDesfazer }));
    fireEvent.click(screen.getByRole('button', { name: 'Desfazer' }));
    esperarFechar();
    expect(aoDesfazer).toHaveBeenCalledTimes(1);
    expect(comTexto(MENSAGENS.entrada_invalida.texto)).toHaveLength(0);
  });

  it('ADMAUTH-17 feedback.sucesso preenche o e-mail em "Convite enviado para <e-mail>."', () => {
    mostrar(() => feedback.sucesso('convite_enviado', { valores: { email: 'convidado@kofi.test' } }));
    expect(screen.getByRole('status').textContent).toContain('Convite enviado para convidado@kofi.test.');
  });

  it('CASCA-28 a ação do toast de erro roda aoClicar uma vez', () => {
    const aoClicar = vi.fn();
    mostrar(() => feedback.erro('falha_rede', { acao: { rotulo: 'Tentar novamente', aoClicar } }));
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(aoClicar).toHaveBeenCalledTimes(1);
  });
});
