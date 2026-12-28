// @vitest-environment jsdom
import { ProvedorFeedback } from '@kofi/ui';
import { cleanup, configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProvedorDados } from '../../../../cliente/provedor-dados';
import { FormularioNovaApostila } from './formulario-apostila';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

// A espera de 300 ms do campo e a consulta são de verdade.
configure({ asyncUtilTimeout: 3000 });

const CONCURSO = '01900000-0000-7000-8000-00000000e001';
const DI = '01900000-0000-7000-8000-00000000e0d1';
const HB = '01900000-0000-7000-8000-00000000e0b1';
const FRENTES = [
  { id: DI, codigo: 'DI', nome: 'Diplomacia' },
  { id: HB, codigo: 'HB', nome: 'História do Brasil' },
];
/** O servidor: 24 subtópicos, 12 por frente, com o nome acentuado. */
const SUBTOPICOS = [DI, HB].flatMap((frenteId, f) =>
  Array.from({ length: 12 }, (_, i) => ({
    id: `01900000-0000-7000-8000-00000000${f}${String(i).padStart(3, '0')}`,
    codigo: `${f === 0 ? 'DI' : 'HB'}-1.${String(i + 1).padStart(2, '0')}`,
    nome: `Política ${i + 1}`,
    frenteId,
  })),
);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Responde a busca de subtópicos como o servidor (frente, texto e 20 no máximo) e a criação com a apostila. */
function servidorFalso() {
  const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const espiao = vi.fn(async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return Response.json({ id: SUBTOPICOS[0]?.id, concursoId: CONCURSO, codigo: 'X', titulo: 'X', trilha: 'iniciante', status: 'publicado', duracaoMin: 5, versao: 1, corpoMd: '# X', subtopico: { codigo: 'X', nome: 'X' } });
    const busca = new URL(url, 'http://kofi.test').searchParams;
    const q = semAcento(busca.get('q') ?? '');
    const itens = SUBTOPICOS.filter((s) => (!busca.get('frenteId') || s.frenteId === busca.get('frenteId')) && semAcento(`${s.codigo} ${s.nome}`).includes(q)).slice(0, 20);
    return Response.json({ itens });
  });
  vi.stubGlobal('fetch', espiao);
  return espiao;
}

function abrirFormulario() {
  render(
    <ProvedorDados>
      <ProvedorFeedback />
      <FormularioNovaApostila concursoId={CONCURSO} frentes={FRENTES} />
    </ProvedorDados>,
  );
  return { subtopico: screen.getByRole('combobox', { name: 'Subtópico' }), frente: screen.getByRole('combobox', { name: 'Frente' }) as HTMLSelectElement };
}

/** Foca o campo e clica na sugestão com o rótulo dado. */
async function escolherSugestao(subtopico: HTMLElement, rotulo: string) {
  await userEvent.click(subtopico);
  await userEvent.click(within(await screen.findByRole('listbox', { name: 'Subtópico' })).getByRole('option', { name: rotulo }));
}

/** Escreve o Markdown e manda criar. */
async function criar(markdown: string) {
  await userEvent.type(screen.getByRole('textbox', { name: /Markdown da apostila/ }), markdown);
  await userEvent.click(screen.getByRole('button', { name: 'Criar apostila' }));
}

const sugeridas = async () => within(await screen.findByRole('listbox', { name: 'Subtópico' })).queryAllByRole('option').map(({ textContent }) => textContent);

describe('"Nova apostila" com frente e autossugestão', () => {
  it('ADMIMP-10 o campo "Frente" traz "Todas as frentes" e as frentes do concurso, e o "Subtópico" é de autossugestão', () => {
    servidorFalso();
    const { frente, subtopico } = abrirFormulario();
    expect([...frente.options].map(({ textContent }) => textContent)).toEqual(['Todas as frentes', 'DI · Diplomacia', 'HB · História do Brasil']);
    expect(subtopico.getAttribute('aria-autocomplete')).toBe('list');
  });

  it('ADMIMP-11 ao focar, sugere os 20 primeiros como "<código> · <nome>"; a frente e o texto sem acento restringem; sem nenhum, a mensagem', async () => {
    const espiao = servidorFalso();
    const { frente, subtopico } = abrirFormulario();
    await userEvent.click(subtopico);
    await waitFor(async () => expect(await sugeridas()).toHaveLength(20));
    expect((await sugeridas())[0]).toBe('DI-1.01 · Política 1');
    expect(String(espiao.mock.calls[0]?.[0])).toBe(`/api/v1/admin/conteudos/subtopicos?concursoId=${CONCURSO}`);

    await userEvent.selectOptions(frente, HB);
    await userEvent.type(subtopico, 'POLITICA 1');
    await waitFor(async () => expect(await sugeridas()).toEqual(['HB-1.01 · Política 1', 'HB-1.10 · Política 10', 'HB-1.11 · Política 11', 'HB-1.12 · Política 12']));
    expect(String(espiao.mock.lastCall?.[0])).toBe(`/api/v1/admin/conteudos/subtopicos?concursoId=${CONCURSO}&frenteId=${HB}&q=POLITICA+1`);

    await userEvent.type(subtopico, 'zzz');
    expect(await screen.findByText('Nenhum subtópico encontrado.')).toBeTruthy();
  });

  it('ADMIMP-12 escolher com as setas e Enter e salvar envia o subtópico escolhido', async () => {
    const espiao = servidorFalso();
    const { subtopico } = abrirFormulario();
    await userEvent.type(subtopico, 'hb-1.0');
    await waitFor(async () => expect((await sugeridas())[0]).toBe('HB-1.01 · Política 1'));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect((subtopico as HTMLInputElement).value).toBe('HB-1.02 · Política 2');

    await criar('# Escolhida');
    await waitFor(() => expect(espiao.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(true));
    const [, init] = espiao.mock.calls.find(([, chamada]) => chamada?.method === 'POST') ?? [];
    expect(JSON.parse(String(init?.body))).toEqual({ concursoId: CONCURSO, subtopicoId: SUBTOPICOS[13]?.id, trilha: 'iniciante', corpoMd: '# Escolhida' });
  });

  it('ADMIMP-12 editar o texto depois da escolha limpa o subtópico, e salvar pede "Escolha o subtópico."', async () => {
    const espiao = servidorFalso();
    const { subtopico } = abrirFormulario();
    await escolherSugestao(subtopico, 'DI-1.03 · Política 3');
    await userEvent.type(subtopico, 'x');
    await criar('# Outra');
    expect(await screen.findByText('Escolha o subtópico.')).toBeTruthy();
    expect(espiao.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
  });

  it('ADMIMP-13 trocar para outra frente limpa o subtópico escolhido; trocar para a frente dele ou "Todas" o mantém', async () => {
    servidorFalso();
    const { frente, subtopico } = abrirFormulario();
    await escolherSugestao(subtopico, 'DI-1.05 · Política 5');

    await userEvent.selectOptions(frente, DI);
    await userEvent.selectOptions(frente, '');
    expect((subtopico as HTMLInputElement).value).toBe('DI-1.05 · Política 5');

    await userEvent.selectOptions(frente, HB);
    await waitFor(() => expect((subtopico as HTMLInputElement).value).toBe(''));
    await criar('# Outra');
    expect(await screen.findByText('Escolha o subtópico.')).toBeTruthy();
  });
});
