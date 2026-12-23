// @vitest-environment jsdom
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErroApi } from './api-cliente';
import { criarClienteDados } from './provedor-dados';

afterEach(cleanup);

/** Monta uma consulta que sempre falha com o erro dado e devolve quantas vezes ela rodou. */
async function tentativasAteFalhar(erro: Error): Promise<number> {
  const consulta = vi.fn(async () => {
    throw erro;
  });
  function Consulta() {
    const { status } = useQuery({ queryKey: ['teste', erro.message], queryFn: consulta, retryDelay: 1 });
    return <p>{status}</p>;
  }
  render(
    <QueryClientProvider client={criarClienteDados()}>
      <Consulta />
    </QueryClientProvider>,
  );
  await waitFor(() => expect(screen.getByText('error')).toBeTruthy());
  return consulta.mock.calls.length;
}

describe('provedor de dados', () => {
  it('CASCA-41 falha_rede ganha uma nova tentativa, e só uma', async () => {
    expect(await tentativasAteFalhar(new ErroApi('falha_rede'))).toBe(2);
  });

  it.each(['sem_permissao', 'erro_inesperado', 'nao_autenticado', 'erro_interno'])('CASCA-41 ErroApi %s não é repetido', async (codigo) => {
    expect(await tentativasAteFalhar(new ErroApi(codigo, 500))).toBe(1);
  });

  it('CASCA-41 erro que não é ErroApi não é repetido', async () => {
    expect(await tentativasAteFalhar(new Error('quebrou'))).toBe(1);
  });
});
