// @vitest-environment jsdom
import { CascaAplicacao } from '@kofi/ui';
import { cleanup, render, screen, within } from '@testing-library/react';
import { existsSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DISPONIVEIS, visiveis } from '../../../navegacao/disponibilidade';
import { ITENS_ALUNO, RECURSOS_TOPO } from '../../../navegacao/itens';
import { CascaAluno } from './casca-aluno';

vi.mock('next/navigation', () => ({ usePathname: () => '/inicio' }));

afterEach(cleanup);

const menuPrincipal = () => within(screen.getByRole('navigation', { name: 'Menu principal' }));
const barraSuperior = () => within(screen.getByRole('banner'));

/** A casca com tudo disponível, para ver os itens que a lista de disponibilidade esconde hoje. */
function renderizarTudoDisponivel() {
  render(
    <CascaAplicacao itens={ITENS_ALUNO} recursosTopo={RECURSOS_TOPO}>
      <h1>Conteúdo</h1>
    </CascaAplicacao>,
  );
}

describe('casca do aluno', () => {
  it('CASCA-06 a barra superior mostra o logo oficial para /inicio e o botão "Menu da conta", e nada mais', () => {
    render(<CascaAluno>conteúdo</CascaAluno>);
    const barra = barraSuperior();
    const links = barra.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute('href')).toBe('/inicio');
    const logo = within(links[0] as HTMLElement).getByRole('img', { name: 'Kofi Concursos' });
    expect(logo.getAttribute('src')).toContain('kofi-concursos-horizontal.png');
    expect(logo.getAttribute('height')).toBe('112');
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
    render(<CascaAluno>conteúdo</CascaAluno>);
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
    render(<CascaAluno>conteúdo</CascaAluno>);
    const barra = barraSuperior();
    for (const rotulo of ['Buscar', 'Notificações', 'Ajuda']) {
      expect(barra.queryByRole('button', { name: rotulo })).toBeNull();
    }
    cleanup();
    // Controle: disponíveis, eles aparecem.
    render(
      <CascaAplicacao itens={[]} recursosTopo={visiveis(RECURSOS_TOPO, new Set(['busca', 'sineta', 'ajuda']))}>
        conteúdo
      </CascaAplicacao>,
    );
    for (const rotulo of ['Buscar', 'Notificações', 'Ajuda']) {
      expect(barraSuperior().getByRole('button', { name: rotulo })).toBeTruthy();
    }
  });
});
