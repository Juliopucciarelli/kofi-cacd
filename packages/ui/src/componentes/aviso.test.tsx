// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Aviso } from './aviso';

afterEach(cleanup);

describe('Aviso', () => {
  it.each(['informacao', 'sucesso', 'aviso', 'perigo'] as const)('CASCA-29 tipo %s mostra ícone, título, texto e até uma ação', (tipo) => {
    const { container } = render(
      <Aviso tipo={tipo} titulo="Sua licença termina em 7 dias" acao={{ rotulo: 'Renovar', href: '/assinatura' }}>
        Licença anual ativa até 28/12/2026.
      </Aviso>,
    );
    const aviso = container.firstElementChild as HTMLElement;
    expect(aviso.getAttribute('data-tipo')).toBe(tipo);
    expect(aviso.className).toContain(`bg-${tipo}-suave`);
    expect(aviso.querySelectorAll('svg')).toHaveLength(1);
    expect(screen.getByText('Sua licença termina em 7 dias')).toBeTruthy();
    expect(screen.getByText('Licença anual ativa até 28/12/2026.')).toBeTruthy();
    const links = screen.getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([['Renovar', '/assinatura']]);
    expect(screen.queryByRole('button', { name: 'Fechar' })).toBeNull();
  });

  it('CASCA-29 sem ação não mostra link', () => {
    render(<Aviso tipo="informacao" titulo="Título">Texto</Aviso>);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('CASCA-29 dispensável: "Fechar" esconde o aviso até a página abrir de novo', () => {
    const pagina = () => (
      <Aviso tipo="aviso" titulo="Alerta legislativo" dispensavel>
        Lei alterada.
      </Aviso>
    );
    render(pagina());
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByText('Alerta legislativo')).toBeNull();
    cleanup();
    render(pagina());
    expect(screen.getByText('Alerta legislativo')).toBeTruthy();
  });
});
