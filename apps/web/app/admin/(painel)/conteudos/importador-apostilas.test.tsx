// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { responderFetch } from '../../../../teste/fetch-falso';
import { ImportadorApostilas } from './importador-apostilas';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

const CACD = '01900000-0000-7000-8000-000000000001';
const INICIANTE = '# Diplomacia\n\nTexto iniciante.';
const AVANCADA = '# Diplomacia avançada\n\nTexto avançado.';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function escolherEVerPrevia() {
  const usuario = userEvent.setup();
  render(<ImportadorApostilas concursos={[{ valor: CACD, rotulo: 'CACD' }]} concursoId={CACD} />);
  await usuario.upload(screen.getByLabelText('Arquivos .md das apostilas'), [
    new File([INICIANTE], 'Apostila_Iniciante_Kofi_DI-1.A.md', { type: 'text/markdown' }),
    new File([new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode(AVANCADA)])], 'Apostila_Canonica_Kofi_DI-1.A.md', { type: 'text/markdown' }),
  ]);
  expect(screen.getByText(/2 arquivos · 1 KB/)).toBeTruthy();
  await usuario.click(screen.getByRole('button', { name: 'Ver prévia' }));
}

describe('importador de apostilas', () => {
  it('CONTEUDO-01 manda o concurso e cada .md com o nome e o texto exato e mostra novas, alteradas, iguais, recusados, por trilha e cada arquivo recusado', async () => {
    const espiao = responderFetch({
      tipo: 'previa',
      novas: 3,
      alteradas: 2,
      iguais: 7,
      porTrilha: { iniciante: 4, avancado: 1 },
      recusadas: [{ arquivo: 'Resumo.md', motivo: 'Nome fora do padrão' }],
    });
    await escolherEVerPrevia();

    const previa = await screen.findByRole('region', { name: 'Prévia da importação' });
    const chamada = espiao.mock.calls[0];
    expect({ url: chamada?.[0], metodo: chamada?.[1]?.method, corpo: JSON.parse(String(chamada?.[1]?.body)) as unknown }).toEqual({
      url: '/api/v1/admin/conteudos/importacoes/previa',
      metodo: 'POST',
      corpo: {
        concursoId: CACD,
        arquivos: [
          { nome: 'Apostila_Iniciante_Kofi_DI-1.A.md', conteudo: INICIANTE },
          { nome: 'Apostila_Canonica_Kofi_DI-1.A.md', conteudo: `\uFEFF${AVANCADA}` },
        ],
      },
    });
    const contagem = (rotulo: string) => within(previa).getByText(rotulo).nextElementSibling?.textContent;
    expect([contagem('Novas'), contagem('Alteradas'), contagem('Iguais'), contagem('Arquivos recusados')]).toEqual(['3', '2', '7', '1']);
    expect(within(previa).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Iniciante: 4', 'Avançada: 1']);
    const tabela = within(previa).getByRole('table', { name: 'Arquivos recusados' });
    expect(within(tabela).getAllByRole('cell').map((celula) => celula.textContent)).toEqual(['Resumo.md', 'Nome fora do padrão']);
  });

  it('CONTEUDO-07 mostra o motivo quando o envio inteiro é recusado', async () => {
    responderFetch({ tipo: 'recusado', motivo: 'O envio passa de 25 MB.' });
    await escolherEVerPrevia();
    expect(await screen.findByText('Arquivo recusado')).toBeTruthy();
    expect(screen.getByText('O envio passa de 25 MB.')).toBeTruthy();
  });
});
