// @vitest-environment jsdom
import { ProvedorFeedback } from '@kofi/ui';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProvedorDados } from '../../../../cliente/provedor-dados';
import { responderFetch } from '../../../../teste/fetch-falso';
import { FormularioEditarApostila, FormularioNovaApostila } from './formulario-apostila';

// O formulário volta à lista com push; aqui só se confere o destino.
const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: () => undefined }) }));

afterEach(() => [cleanup(), vi.unstubAllGlobals(), push.mockReset()]);

/** O formulário com o aviso da página ao lado. */
const abrir = (formulario: ReactNode) =>
  render(
    <>
      <ProvedorFeedback />
      {formulario}
    </>,
  );

const CONCURSO = '01900000-0000-7000-8000-000000000c01';
const FRENTE = '01900000-0000-7000-8000-0000000000f1';
const SUBTOPICOS = [
  { id: '01900000-0000-7000-8000-0000000000b1', codigo: 'DI-1.A', nome: 'Diplomação e Itamaraty', frenteId: FRENTE },
  { id: '01900000-0000-7000-8000-0000000000b2', codigo: 'HB-2.C', nome: 'História do Brasil', frenteId: FRENTE },
];
const APOSTILA = {
  id: '01900000-0000-7000-8000-0000000000a1',
  concursoId: CONCURSO,
  codigo: 'DI-1.A-AVANCADO',
  titulo: 'Diplomacia',
  trilha: 'avancado' as const,
  status: 'publicado' as const,
  duracaoMin: 15,
  versao: 2,
  corpoMd: '# Diplomacia\n',
  subtopico: { codigo: 'DI-1.A', nome: 'Diplomação e Itamaraty' },
};

const erro = (codigo: string) => ({ erro: { codigo, mensagem: 'ignorada' } });

/**
 * Abre a criação. A busca de subtópicos (ADMIMP-11) responde à parte, filtrando sem acento como o servidor;
 * o espião de `responderFetch` segue vendo só a criação.
 */
function abrirNova() {
  const criacao = globalThis.fetch;
  const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (!url.includes('/subtopicos')) return criacao(url, init);
    const termo = semAcento(new URL(url, 'http://kofi.test').searchParams.get('q') ?? '');
    return Response.json({ itens: SUBTOPICOS.filter(({ codigo, nome }) => semAcento(`${codigo} ${nome}`).includes(termo)) });
  });
  return abrir(
    <ProvedorDados>
      <FormularioNovaApostila concursoId={CONCURSO} frentes={[{ id: FRENTE, codigo: 'DI', nome: 'Diplomacia' }]} />
    </ProvedorDados>,
  );
}

/** Abre a edição; `duracao` troca a duração digitada no campo. */
function abrirEdicao() {
  const usuario = userEvent.setup();
  abrir(<FormularioEditarApostila apostila={APOSTILA} />);
  const duracao = async (valor: string) => {
    const campo = screen.getByRole('spinbutton', { name: 'Duração (minutos)' });
    await usuario.clear(campo);
    await usuario.type(campo, valor);
  };
  const salvar = () => usuario.click(screen.getByRole('button', { name: 'Salvar' }));
  return { usuario, duracao, salvar };
}

async function preencherNova() {
  const usuario = userEvent.setup();
  // O subtópico é de autossugestão (ADMIMP-11): a busca sem acento deixa só o de Diplomação.
  await usuario.type(screen.getByRole('combobox', { name: 'Subtópico' }), 'diplomacao');
  const sugestoes = await screen.findByRole('listbox', { name: 'Subtópico' });
  await waitFor(() => expect(within(sugestoes).getAllByRole('option').map((opcao) => opcao.textContent)).toEqual(['DI-1.A · Diplomação e Itamaraty']));
  await usuario.click(within(sugestoes).getByRole('option', { name: 'DI-1.A · Diplomação e Itamaraty' }));
  await usuario.click(screen.getByRole('radio', { name: 'Avançada' }));
  await usuario.type(screen.getByRole('textbox', { name: /Markdown da apostila/ }), '# Diplomacia');
  await usuario.click(screen.getByRole('button', { name: 'Criar apostila' }));
}

describe('formulários de apostila', () => {
  it('CONTEUDO-18 "Nova apostila" envia o concurso, o subtópico, a trilha e o Markdown e volta à lista com "Apostila <código> criada."', async () => {
    const espiao = responderFetch(APOSTILA);
    abrirNova();
    await preencherNova();

    expect(await screen.findByText('Apostila DI-1.A-AVANCADO criada.')).toBeTruthy();
    const [url, init] = espiao.mock.calls[0] ?? [];
    expect([url, init?.method]).toEqual(['/api/v1/admin/conteudos', 'POST']);
    expect(JSON.parse(String(init?.body))).toEqual({ concursoId: CONCURSO, subtopicoId: SUBTOPICOS[0]?.id, trilha: 'avancado', corpoMd: '# Diplomacia' });
    expect(push).toHaveBeenCalledWith(`/admin/conteudos?concurso=${CONCURSO}`);
  });

  it('CONTEUDO-18 a recusa do Markdown aparece no campo do Markdown, e a apostila repetida no campo do subtópico', async () => {
    responderFetch(erro('apostila_sem_titulo'), 400);
    abrirNova();
    await preencherNova();
    expect(await screen.findByText('Sem título (# ) na primeira linha')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: /Markdown da apostila/ }).getAttribute('aria-invalid')).toBe('true');
    cleanup();

    responderFetch(erro('apostila_ja_existe'), 409);
    abrirNova();
    await preencherNova();
    expect(await screen.findByText('Já existe apostila deste subtópico nesta trilha.')).toBeTruthy();
    expect(screen.getByRole('combobox', { name: 'Subtópico' }).getAttribute('aria-invalid')).toBe('true');
    expect(push).not.toHaveBeenCalled();
  });

  it('CONTEUDO-19 "Editar apostila" envia título, duração em número, status e Markdown e mostra "Apostila <código> salva."', async () => {
    const espiao = responderFetch(APOSTILA);
    const { usuario, duracao, salvar } = abrirEdicao();
    await duracao('40');
    await usuario.click(screen.getByRole('radio', { name: 'Arquivado' }));
    await salvar();

    expect(await screen.findByText('Apostila DI-1.A-AVANCADO salva.')).toBeTruthy();
    const [url, init] = espiao.mock.calls[0] ?? [];
    expect([url, init?.method]).toEqual([`/api/v1/admin/conteudos/${APOSTILA.id}`, 'PATCH']);
    expect(JSON.parse(String(init?.body))).toEqual({ titulo: 'Diplomacia', duracaoMin: 40, status: 'arquivado', corpoMd: '# Diplomacia\n' });
  });

  it('CONTEUDO-19 duração fora de 5 a 999 é recusada no campo sem ir ao servidor; o caractere nulo volta no campo do Markdown', async () => {
    const espiao = responderFetch(erro('apostila_caractere_nulo'), 400);
    const { duracao, salvar } = abrirEdicao();
    await duracao('4');
    await salvar();
    expect(await screen.findByText('Use de 5 a 999 minutos.')).toBeTruthy();
    expect(espiao).not.toHaveBeenCalled();

    await duracao('20');
    await salvar();
    expect(await screen.findByText('Caractere nulo no texto')).toBeTruthy();
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Markdown da apostila' }).getAttribute('aria-invalid')).toBe('true'));
  });
});
