// @vitest-environment jsdom
import { ProvedorFeedback } from '@kofi/ui';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { responderFetch as responder } from '../../../../teste/fetch-falso';
import { ImportadorArvore } from './importador-arvore';

const roteador = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => roteador }));

const CACD = '01900000-0000-7000-8000-000000000001';
const TJSP = '01900000-0000-7000-8000-000000000002';
const CSV = '"codigo","pai_codigo","nivel_arvore","ordem","nome","faixa_incidencia_ref"\r\n"F1","","1","1","História",""\r\n';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  roteador.replace.mockReset();
});

async function escolherEVerPrevia() {
  const usuario = userEvent.setup();
  render(
    <>
      <ProvedorFeedback />
      <ImportadorArvore
        concursos={[
          { valor: CACD, rotulo: 'CACD' },
          { valor: TJSP, rotulo: 'Escrevente TJSP' },
        ]}
        concursoId={CACD}
      />
    </>,
  );
  await usuario.upload(screen.getByLabelText('Arquivo CSV da árvore'), new File([CSV], 'arvore.csv', { type: 'text/csv' }));
  expect(screen.getByText(/arvore\.csv · 1 KB/)).toBeTruthy();
  await usuario.click(screen.getByRole('button', { name: 'Ver prévia' }));
  return usuario;
}

describe('importador da árvore', () => {
  it('ARVORE-01 manda o concurso e o CSV escolhidos para a prévia e mostra o resumo com os nomes das faixas (ARVORE-19)', async () => {
    const espiao = responder({
      tipo: 'previa',
      novos: 1,
      alterados: 0,
      iguais: 0,
      paisDeduzidos: 0,
      ausentes: [],
      porFaixa: [
        { faixa: 'A', rotulo: 'Muito Alta', total: 0 },
        { faixa: 'B', rotulo: 'Alta', total: 0 },
        { faixa: 'C', rotulo: 'Média', total: 0 },
        { faixa: 'D', rotulo: 'Complementar', total: 0 },
      ],
      recusadas: [],
    });
    await escolherEVerPrevia();

    const previa = await screen.findByRole('region', { name: 'Prévia da importação' });
    const [url, init] = espiao.mock.calls[0] ?? [];
    expect(url).toBe('/api/v1/admin/assuntos/importacoes/previa');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ concursoId: CACD, arquivoNome: 'arvore.csv', conteudo: CSV });
    expect(within(previa).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Muito Alta: 0', 'Alta: 0', 'Média: 0', 'Complementar: 0']);
  });

  it('ARVORE-15 mostra o motivo quando o arquivo inteiro é recusado', async () => {
    responder({ tipo: 'recusado', motivo: 'O arquivo não tem nenhuma linha.' });
    await escolherEVerPrevia();
    expect(await screen.findByText('Arquivo recusado')).toBeTruthy();
    expect(screen.getByText('O arquivo não tem nenhuma linha.')).toBeTruthy();
  });

  it('ARVORE-01 trocar o concurso abre a página dele, que mostra os totais desse concurso', async () => {
    const usuario = userEvent.setup();
    render(<ImportadorArvore concursos={[{ valor: CACD, rotulo: 'CACD' }, { valor: TJSP, rotulo: 'Escrevente TJSP' }]} concursoId={CACD} />);
    expect((screen.getByLabelText('Concurso') as HTMLSelectElement).value).toBe(CACD);
    await usuario.selectOptions(screen.getByLabelText('Concurso'), TJSP);
    expect(roteador.replace).toHaveBeenCalledWith(`/admin/assuntos?concurso=${TJSP}`);
  });
});
