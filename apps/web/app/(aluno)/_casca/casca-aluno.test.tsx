// @vitest-environment jsdom
import { CascaAplicacao, MENSAGENS, ProvedorFeedback } from '@kofi/ui';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { existsSync } from 'node:fs';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { desfazerLargura, simularLargura } from '../../../../../ferramentas/teste/largura-da-tela';
import { ErroApi } from '../../../cliente/api-cliente';
import { sair } from '../../../cliente/sessao';
import { DISPONIVEIS, visiveis } from '../../../navegacao/disponibilidade';
import { ITENS_ALUNO, RECURSOS_TOPO } from '../../../navegacao/itens';
import { CascaAluno } from './casca-aluno';

vi.mock('next/navigation', () => ({ usePathname: () => '/inicio' }));
// O "Sair" de verdade é provado em sessao.integration.test.ts; aqui só a ligação da casca a ele.
vi.mock('../../../cliente/sessao', () => ({ sair: vi.fn(async () => {}) }));

beforeAll(() => {
  // O Radix mede o menu suspenso com ResizeObserver, que o jsdom não tem.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

beforeEach(() => {
  // A barra superior de CASCA-06 é a do desktop (AD-006); "Abrir menu" é só do celular (CASCA-13).
  simularLargura('desktop');
});

afterEach(() => {
  cleanup();
  desfazerLargura();
  vi.mocked(sair).mockReset();
});

const USUARIO = { nome: 'Ana Souza', email: 'ana@kofi.test' };

const menuPrincipal = () => within(screen.getByRole('navigation', { name: 'Menu principal' }));

/** A barra superior: o cabeçalho com o logo e o canto com recursos e conta, que vem depois do menu no DOM (CASCA-15). */
function barraSuperior() {
  const partes = [...document.querySelectorAll<HTMLElement>('[data-barra-superior]')];
  return {
    getAllByRole: (papel: 'link' | 'button') => partes.flatMap((parte) => within(parte).queryAllByRole(papel)),
    queryByRole: (papel: 'button', opcoes: { name: string }) => partes.map((parte) => within(parte).queryByRole(papel, opcoes)).find(Boolean) ?? null,
    getByRole: (papel: 'button', opcoes: { name: string }) => {
      const achado = partes.map((parte) => within(parte).queryByRole(papel, opcoes)).find(Boolean);
      if (!achado) throw new Error(`barra superior sem ${papel} "${opcoes.name}"`);
      return achado;
    },
  };
}

/** A casca com tudo disponível, para ver os itens que a lista de disponibilidade esconde hoje. */
function renderizarTudoDisponivel() {
  render(
    <CascaAplicacao variante="aluno" itens={ITENS_ALUNO} recursosTopo={RECURSOS_TOPO} usuario={USUARIO} aoSair={async () => {}}>
      <h1>Conteúdo</h1>
    </CascaAplicacao>,
  );
}

describe('casca do aluno', () => {
  it('CASCA-06 a barra superior mostra o logo oficial para /inicio e o botão "Menu da conta", e nada mais', () => {
    render(<CascaAluno usuario={USUARIO}>conteúdo</CascaAluno>);
    const barra = barraSuperior();
    const links = barra.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute('href')).toBe('/inicio');
    const logo = within(links[0] as HTMLElement).getByRole('img', { name: 'Kofi Concursos' });
    expect(logo.getAttribute('src')).toContain('kofi-concursos-horizontal.png');
    expect(logo.getAttribute('height')).toBe('104');
    expect(logo.getAttribute('class')).toContain('h-8');
    expect(existsSync('apps/web/public/marca/kofi-concursos-horizontal.png')).toBe(true);
    const botoes = barra.getAllByRole('button');
    expect(botoes.map((botao) => botao.getAttribute('aria-label'))).toEqual(['Menu da conta']);
  });

  it('CASCA-07 o menu lateral tem os 10 itens, nesta ordem, com estes rótulos e rotas', () => {
    expect(ITENS_ALUNO.map(({ rotulo, rota }) => [rotulo, rota])).toEqual([
      ['Tela Inicial', '/inicio'],
      ['Raio-X do Edital', '/raio-x'],
      ['Cronograma', '/cronograma'],
      ['Questões', '/questoes'],
      ['Simulados', '/simulados'],
      ['Flashcards', '/flashcards'],
      ['Idiomas & Lit IA', '/idiomas'],
      ['Discursivas IA', '/discursivas'],
      ['Atualidades', '/atualidades'],
      ['Meu Caderno', '/caderno'],
    ]);
    renderizarTudoDisponivel();
    const links = menuPrincipal().getAllByRole('link');
    expect(links.map((link) => [link.textContent?.replace('Grátis', ''), link.getAttribute('href')])).toEqual(
      ITENS_ALUNO.map(({ rotulo, rota }) => [rotulo, rota]),
    );
  });

  it('CASCA-08 o menu só mostra o que está disponível; nesta feature, só a Tela Inicial', () => {
    expect([...DISPONIVEIS]).toEqual(['inicio']);
    render(<CascaAluno usuario={USUARIO}>conteúdo</CascaAluno>);
    const links = menuPrincipal().getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Tela Inicial']);
  });

  it('CASCA-08 cada item disponível tem a página na rota que declara', () => {
    for (const { rota } of visiveis(ITENS_ALUNO)) {
      expect(existsSync(`apps/web/app/(aluno)${rota}/page.tsx`), rota).toBe(true);
    }
  });

  it('CASCA-09 Raio-X do Edital, Cronograma e Meu Caderno levam o selo "Grátis", e só eles', () => {
    renderizarTudoDisponivel();
    const comSelo = menuPrincipal()
      .getAllByRole('link')
      .filter((link) => within(link).queryByText('Grátis'))
      .map((link) => link.textContent?.replace('Grátis', ''));
    expect(comSelo).toEqual(['Raio-X do Edital', 'Cronograma', 'Meu Caderno']);
  });

  it('CASCA-14 busca, sineta e Ajuda indisponíveis não aparecem na barra superior', () => {
    render(<CascaAluno usuario={USUARIO}>conteúdo</CascaAluno>);
    const barra = barraSuperior();
    for (const rotulo of ['Buscar', 'Notificações', 'Ajuda']) {
      expect(barra.queryByRole('button', { name: rotulo })).toBeNull();
    }
    cleanup();
    // Controle: disponíveis, eles aparecem.
    render(
      <CascaAplicacao variante="aluno" itens={[]} recursosTopo={visiveis(RECURSOS_TOPO, new Set(['busca', 'sineta', 'ajuda']))} usuario={USUARIO} aoSair={async () => {}}>
        conteúdo
      </CascaAplicacao>,
    );
    for (const rotulo of ['Buscar', 'Notificações', 'Ajuda']) {
      expect(barraSuperior().getByRole('button', { name: rotulo })).toBeTruthy();
    }
  });

  it('CASCA-11 "Sair" na casca do aluno chama sair()', async () => {
    const usuario = userEvent.setup();
    render(<CascaAluno usuario={USUARIO}>conteúdo</CascaAluno>);
    await usuario.click(screen.getByRole('button', { name: 'Menu da conta' }));
    await usuario.click(screen.getByRole('menuitem', { name: 'Sair' }));
    expect(sair).toHaveBeenCalledTimes(1);
  });

  it('CASCA-11 se o "Sair" falha, o aluno fica na página e vê o erro do catálogo', async () => {
    vi.mocked(sair).mockRejectedValueOnce(new ErroApi('falha_rede'));
    const usuario = userEvent.setup();
    render(
      <>
        <CascaAluno usuario={USUARIO}>conteúdo</CascaAluno>
        <ProvedorFeedback />
      </>,
    );
    await usuario.click(screen.getByRole('button', { name: 'Menu da conta' }));
    await usuario.click(screen.getByRole('menuitem', { name: 'Sair' }));
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(MENSAGENS.falha_rede.texto);
    expect(screen.getByText('conteúdo')).toBeTruthy();
  });
});
