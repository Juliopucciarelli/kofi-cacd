// @vitest-environment jsdom
import type { UltimaImportacaoRes } from '@kofi/contracts';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProvedorDados } from '../../../../cliente/provedor-dados';
import { TelaConteudos } from './tela-conteudos';

const navegacao = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => navegacao }));

const CACD = '01900000-0000-7000-8000-0000000000a1';
const OUTRO = '01900000-0000-7000-8000-0000000000a2';
const CONCURSOS = [
  { valor: CACD, rotulo: 'CACD 2027' },
  { valor: OUTRO, rotulo: 'CACD 2028' },
];
const SEM_IMPORTACAO: UltimaImportacaoRes = { importacao: null };
const EM_ANDAMENTO: UltimaImportacaoRes = {
  importacao: {
    id: '01900000-0000-7000-8000-0000000000b1',
    status: 'em_andamento',
    criadaEm: '27/12/2026 às 09:30',
    adminNome: 'Caio Admin',
    pacotesProcessados: 1,
    pacotesTotal: 4,
    contagens: { criados: 0, alterados: 0, mantidos: 0, recusados: 0 },
    recusadas: [],
  },
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  navegacao.replace.mockClear();
});

/** Responde cada rota pelo fim do caminho: a prévia, a confirmação e a última importação. */
function responderRotas(respostas: { previa?: unknown; confirmacao?: unknown; ultima?: unknown }) {
  const espiao = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url) => {
    const caminho = url.split('?')[0] ?? '';
    if (caminho.endsWith('/previa')) return Response.json(respostas.previa);
    if (caminho.endsWith('/ultima')) return Response.json(respostas.ultima ?? SEM_IMPORTACAO);
    return Response.json(respostas.confirmacao);
  });
  vi.stubGlobal('fetch', espiao);
  return espiao;
}

function telaNoConcurso(concursoId: string, ultima: UltimaImportacaoRes = SEM_IMPORTACAO) {
  return (
    <ProvedorDados>
      <TelaConteudos concursos={CONCURSOS} concursoId={concursoId} ultima={ultima}>
        <p>Lista das apostilas</p>
      </TelaConteudos>
    </ProvedorDados>
  );
}

async function abrirModal(ultima?: UltimaImportacaoRes) {
  const usuario = userEvent.setup();
  const tela = render(telaNoConcurso(CACD, ultima));
  await usuario.click(screen.getByRole('button', { name: 'Importar' }));
  return { usuario, tela, modal: await screen.findByRole('dialog', { name: 'Importar apostilas' }) };
}

const apostila = () => new File(['# Diplomacia\n\nTexto.'], 'Apostila_Iniciante_Kofi_DI-1.A.md', { type: 'text/markdown' });

describe('Conteúdos com a importação no modal', () => {
  it('ADMIMP-01 a página mostra "Importar" à esquerda de "Nova apostila", o concurso no topo e a lista, sem o importador', () => {
    render(telaNoConcurso(CACD));
    expect(screen.getByRole('heading', { level: 1, name: 'Conteúdos' })).toBeTruthy();
    const importar = screen.getByRole('button', { name: 'Importar' });
    const nova = screen.getByRole('link', { name: 'Nova apostila' });
    expect(importar.compareDocumentPosition(nova) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(nova.getAttribute('href')).toBe(`/admin/conteudos/nova?concurso=${CACD}`);
    expect((screen.getByRole('combobox', { name: 'Concurso' }) as HTMLSelectElement).value).toBe(CACD);
    expect(screen.getByText('Lista das apostilas')).toBeTruthy();
    expect(screen.queryByLabelText('Arquivos .md das apostilas')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Ver prévia' })).toBeNull();
  });

  it('ADMIMP-02 "Importar" abre o modal de 720px com o concurso da página, os .md, "Ver prévia" e o acompanhamento', async () => {
    const { modal } = await abrirModal(EM_ANDAMENTO);
    expect(modal.className).toContain('md:max-w-modal-lg');
    expect((within(modal).getByRole('combobox', { name: 'Concurso' }) as HTMLSelectElement).value).toBe(CACD);
    expect(within(modal).getByLabelText('Arquivos .md das apostilas')).toBeTruthy();
    expect(within(modal).getByRole('button', { name: 'Ver prévia' })).toBeTruthy();
    const acompanhamento = within(modal).getByRole('region', { name: 'Última importação' });
    expect(within(acompanhamento).getByText('Em andamento')).toBeTruthy();
    expect(within(acompanhamento).getByText(/Caio Admin/)).toBeTruthy();
    expect(within(acompanhamento).getByText('1 de 4 pacotes de 50 apostilas processados')).toBeTruthy();
  });

  it('ADMIMP-04 fechar depois de confirmar não chama rota nenhuma, e reabrir mostra a importação em andamento', async () => {
    const espiao = responderRotas({
      previa: { tipo: 'previa', novas: 1, alteradas: 0, iguais: 0, porTrilha: { iniciante: 1, avancado: 0 }, recusadas: [] },
      confirmacao: { tipo: 'iniciada', id: '01900000-0000-7000-8000-0000000000b1' },
      ultima: EM_ANDAMENTO,
    });
    const { usuario, modal } = await abrirModal();
    await usuario.upload(within(modal).getByLabelText('Arquivos .md das apostilas'), apostila());
    await usuario.click(within(modal).getByRole('button', { name: 'Ver prévia' }));
    await usuario.click(await within(modal).findByRole('button', { name: 'Confirmar importação' }));
    expect(await within(modal).findByText('Importação em andamento')).toBeTruthy();

    const chamadasAntes = espiao.mock.calls.length;
    await usuario.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.queryByRole('alertdialog')).toBeNull();
    const metodosDepois = espiao.mock.calls.slice(chamadasAntes).map(([, init]) => init?.method ?? 'GET');
    expect(metodosDepois.every((metodo) => metodo === 'GET')).toBe(true);
    expect(espiao.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(2);

    await usuario.click(screen.getByRole('button', { name: 'Importar' }));
    const reaberto = await screen.findByRole('dialog', { name: 'Importar apostilas' });
    const acompanhamento = within(reaberto).getByRole('region', { name: 'Última importação' });
    expect(within(acompanhamento).getByText('Em andamento')).toBeTruthy();
  });

  it('ADMIMP-05 trocar o concurso do topo leva a página ao concurso novo, com o "Nova apostila" dele', async () => {
    const usuario = userEvent.setup();
    const tela = render(telaNoConcurso(CACD));
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Concurso' }), OUTRO);
    expect(navegacao.replace).toHaveBeenLastCalledWith(`/admin/conteudos?concurso=${OUTRO}`);

    tela.rerender(telaNoConcurso(OUTRO));
    expect((screen.getByRole('combobox', { name: 'Concurso' }) as HTMLSelectElement).value).toBe(OUTRO);
    expect(screen.getByRole('link', { name: 'Nova apostila' }).getAttribute('href')).toBe(`/admin/conteudos/nova?concurso=${OUTRO}`);
  });

  it('ADMIMP-17 trocar o concurso no modal leva a página ao concurso novo e o modal segue aberto nele', async () => {
    const { usuario, tela, modal } = await abrirModal();
    await usuario.selectOptions(within(modal).getByRole('combobox', { name: 'Concurso' }), OUTRO);
    expect(navegacao.replace).toHaveBeenLastCalledWith(`/admin/conteudos?concurso=${OUTRO}`);

    tela.rerender(telaNoConcurso(OUTRO));
    const aberto = screen.getByRole('dialog', { name: 'Importar apostilas' });
    expect((within(aberto).getByRole('combobox', { name: 'Concurso' }) as HTMLSelectElement).value).toBe(OUTRO);
    expect(screen.getByRole('link', { name: 'Nova apostila', hidden: true }).getAttribute('href')).toBe(`/admin/conteudos/nova?concurso=${OUTRO}`);
  });

  it('ADMIMP-18 fechar com arquivo escolhido pergunta "Descartar a importação?"; "Cancelar" volta como estava e "Descartar" fecha sem gravar', async () => {
    const espiao = responderRotas({});
    const { usuario, modal } = await abrirModal();
    await usuario.upload(within(modal).getByLabelText('Arquivos .md das apostilas'), apostila());

    await usuario.keyboard('{Escape}');
    const pergunta = await screen.findByRole('alertdialog', { name: 'Descartar a importação?' });
    await usuario.click(within(pergunta).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    const mesmo = screen.getByRole('dialog', { name: 'Importar apostilas' });
    expect((within(mesmo).getByLabelText('Arquivos .md das apostilas') as HTMLInputElement).files?.[0]?.name).toBe('Apostila_Iniciante_Kofi_DI-1.A.md');

    await usuario.click(within(mesmo).getByRole('button', { name: 'Fechar' }));
    await usuario.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Descartar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(espiao.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(0);
  });
});
