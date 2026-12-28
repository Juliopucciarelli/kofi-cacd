// @vitest-environment jsdom
import { CascaAplicacao } from '@kofi/ui';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ITENS_ADMIN, ITENS_ALUNO, RECURSOS_TOPO } from '../../../../navegacao/itens';
import { CascaAdmin } from './casca-admin';

vi.mock('next/navigation', () => ({ usePathname: () => '/admin' }));

afterEach(cleanup);

const USUARIO = { nome: 'Bia Admin', email: 'bia@kofi.test' };
const menuPrincipal = () => within(screen.getByRole('navigation', { name: 'Menu principal' }));

describe('casca do Admin', () => {
  it('CASCA-17 o menu do Admin tem os 16 itens e "Auditoria" (REQ-015), nesta ordem, com estes rótulos', () => {
    expect(ITENS_ADMIN.map(({ rotulo }) => rotulo)).toEqual([
      'Administradores',
      'Auditoria',
      'Concursos',
      'Raio X',
      'Questões',
      'Conteúdos',
      'Atualidades',
      'Simulados',
      'Alertas',
      'Alunos',
      'Pedidos LGPD',
      'Planos e Vouchers',
      'NPS',
      'Métricas',
      'Configurações',
      'Bancas e Editais',
      'Feriados',
    ]);
    // Com tudo disponível, o menu mostra todos na mesma ordem.
    render(
      <CascaAplicacao variante="admin" itens={ITENS_ADMIN} recursosTopo={RECURSOS_TOPO} usuario={USUARIO} aoSair={async () => {}}>
        conteúdo
      </CascaAplicacao>,
    );
    expect(menuPrincipal().getAllByRole('link').map((link) => link.textContent)).toEqual(ITENS_ADMIN.map(({ rotulo }) => rotulo));
  });

  it('CASCA-17 todos os itens do Admin ficam em /admin e nenhum é item do aluno', () => {
    const rotasAluno = new Set<string>(ITENS_ALUNO.map(({ rota }) => rota));
    for (const { rota } of ITENS_ADMIN) {
      expect(rota.startsWith('/admin/'), rota).toBe(true);
      expect(rotasAluno.has(rota), rota).toBe(false);
    }
  });

  it('CASCA-17 do Admin só os itens disponíveis aparecem (Administradores, Auditoria, Raio X, Questões, Conteúdos e Planos e Vouchers), e nenhum item do aluno aparece', () => {
    render(<CascaAdmin usuario={USUARIO}>conteúdo</CascaAdmin>);
    expect(menuPrincipal().queryAllByRole('link').map((link) => link.textContent)).toEqual(['Administradores', 'Auditoria', 'Raio X', 'Questões', 'Conteúdos', 'Planos e Vouchers']);
    for (const { rota } of ITENS_ALUNO) {
      expect(document.querySelector(`a[href="${rota}"]`), rota).toBeNull();
    }
  });

  it('ARVORE-24 o menu do Admin mostra "Raio X", levando a /admin/raiox', () => {
    render(<CascaAdmin usuario={USUARIO}>conteúdo</CascaAdmin>);
    expect(menuPrincipal().getByRole('link', { name: 'Raio X' }).getAttribute('href')).toBe('/admin/raiox');
  });

  it('IMPQ-26 o menu do Admin mostra "Questões", levando a /admin/questoes', () => {
    render(<CascaAdmin usuario={USUARIO}>conteúdo</CascaAdmin>);
    expect(menuPrincipal().getByRole('link', { name: 'Questões' }).getAttribute('href')).toBe('/admin/questoes');
  });

  it('CONTEUDO-24 o menu do Admin mostra "Conteúdos" como item disponível, levando a /admin/conteudos', () => {
    render(<CascaAdmin usuario={USUARIO}>conteúdo</CascaAdmin>);
    expect(menuPrincipal().getByRole('link', { name: 'Conteúdos' }).getAttribute('href')).toBe('/admin/conteudos');
  });

  it('PLANOS-01 o menu do Admin mostra "Planos e Vouchers", levando a /admin/planos', () => {
    render(<CascaAdmin usuario={USUARIO}>conteúdo</CascaAdmin>);
    expect(menuPrincipal().getByRole('link', { name: 'Planos e Vouchers' }).getAttribute('href')).toBe('/admin/planos');
  });

  it('CASCA-16 o aviso "Tela pequena para o Admin" fica acima do conteúdo, escondido a partir de 1280px', () => {
    render(
      <CascaAdmin usuario={USUARIO}>
        <h1>Painel administrativo</h1>
      </CascaAdmin>,
    );
    const conteudo = screen.getByRole('main');
    const titulo = within(conteudo).getByText('Tela pequena para o Admin');
    expect(within(conteudo).getByText('O painel administrativo foi feito para telas a partir de 1280px.')).toBeTruthy();
    expect(titulo.closest('.hidden.max-xl\\:block')).toBeTruthy();
    const cabecalho = within(conteudo).getByRole('heading', { name: 'Painel administrativo' });
    expect(titulo.compareDocumentPosition(cabecalho) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
