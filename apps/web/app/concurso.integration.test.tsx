import { obterPrisma, semear } from '@kofi/db';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { darLicenca, idDoCacd } from '../teste/acesso';
import { cabecalhosCom, renderizarLayout } from '../teste/paginas';
import { entrarComo, usarAmbienteWebDeTeste } from '../teste/sessao';
import PaginaEscolhaConcurso from './(escolha)/concurso/page';
import PaginaTelaInicial from './(aluno)/inicio/page';
import LayoutAluno from './(aluno)/layout';

const requisicao = vi.hoisted(() => ({ cabecalhos: new Headers() }));
vi.mock('next/headers', () => ({ headers: async () => requisicao.cabecalhos }));
vi.mock('next/navigation', async (original) => ({
  ...(await (await import('../teste/navegacao')).semRoteador(original)),
  usePathname: () => '/inicio',
}));

function abrirInicio(cookie: string) {
  requisicao.cabecalhos = cabecalhosCom(cookie);
  return renderizarLayout(() => LayoutAluno({ children: <PaginaTelaInicial /> }));
}

function abrirEscolha(cookie: string) {
  requisicao.cabecalhos = cabecalhosCom(cookie);
  return renderizarLayout(() => PaginaEscolhaConcurso());
}

const concursoDe = async (usuarioId: string) =>
  (await obterPrisma().usuarios.findUniqueOrThrow({ where: { id: usuarioId }, select: { concurso_escolhido_id: true } })).concurso_escolhido_id;

const html = (resultado: { html: string } | { redirect: string }) => ('html' in resultado ? resultado.html : `redirect ${resultado.redirect}`);

beforeAll(async () => {
  await semear(obterPrisma());
});

beforeEach(() => {
  usarAmbienteWebDeTeste();
});

/** Aluno com o CACD escolhido e as licenças dadas, ativas no CACD. */
async function alunoCom(email: string, produtos: string[]) {
  const { cookie, usuarioId } = await entrarComo('aluno', email);
  const concursoId = await idDoCacd();
  await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { concurso_escolhido_id: concursoId } });
  for (const produto of produtos) await darLicenca({ usuarioId, concursoId, produto });
  return cookie;
}

const temUpgrade = async (cookie: string) => /<button[^>]*>Upgrade<\/button>/.test(html(await abrirInicio(cookie)));

describe('botão "Upgrade" no cabeçalho do aluno', () => {
  it('CHECKOUT-07 o aluno sem Passaporte vê o botão "Upgrade"', async () => {
    expect(await temUpgrade(await alunoCom('checkout07-free@kofi.test', []))).toBe(true);
  });

  it('CHECKOUT-07 o aluno com o Passaporte Iniciante vê o botão "Upgrade", mesmo com um avulso', async () => {
    expect(await temUpgrade(await alunoCom('checkout07-iniciante@kofi.test', ['PASSAPORTE_INICIANTE', 'AVULSO_DISCURSIVAS']))).toBe(true);
  });

  it('CHECKOUT-08 o aluno com o Passaporte Avançado não vê o botão "Upgrade"', async () => {
    expect(await temUpgrade(await alunoCom('checkout08-avancado@kofi.test', ['PASSAPORTE_AVANCADO']))).toBe(false);
    expect(await temUpgrade(await alunoCom('checkout08-ambos@kofi.test', ['PASSAPORTE_INICIANTE', 'PASSAPORTE_AVANCADO']))).toBe(false);
  });
});

// Os casos mudam os concursos ativos da base: a ordem importa (um ativo → dois ativos → nenhum ativo).
describe('escolha do concurso nas páginas do aluno', () => {
  it('CHECKOUT-01 com só o CACD ativo, o aluno novo abre /inicio direto e fica com o CACD gravado', async () => {
    const { cookie, usuarioId } = await entrarComo('aluno', 'checkout01-pagina@kofi.test');

    expect(html(await abrirInicio(cookie))).toMatch(/<h1[^>]*>Tela Inicial<\/h1>/);
    expect(await concursoDe(usuarioId)).toBe(await idDoCacd());
    expect(await abrirEscolha(cookie)).toEqual({ redirect: '/inicio' });
  });

  it('CHECKOUT-02 com dois concursos ativos, o aluno novo vai a /concurso, que lista só os ativos em ordem de nome', async () => {
    await obterPrisma().concursos.create({ data: { sigla: 'ADV', nome: 'Advocacia — OAB', status: 'ativo' } });
    const { cookie, usuarioId } = await entrarComo('aluno', 'checkout02-pagina@kofi.test');

    expect(await abrirInicio(cookie)).toEqual({ redirect: '/concurso' });
    const pagina = html(await abrirEscolha(cookie));
    expect(pagina).toMatch(/<h1[^>]*>Escolha seu concurso<\/h1>/);
    const botoes = [...pagina.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map(([, nome]) => nome);
    expect(botoes).toEqual(['Advocacia — OAB', 'CACD — Concurso de Admissão à Carreira de Diplomata (IRBr)']);
    expect(pagina).not.toContain('TJSP');
    await obterPrisma().concursos.deleteMany({ where: { sigla: 'ADV' } });
    expect(await concursoDe(usuarioId)).toBeNull();
  });

  it('CHECKOUT-04 quem já escolheu abre /inicio com o mesmo concurso e /concurso o leva a /inicio, sem troca', async () => {
    const { cookie, usuarioId } = await entrarComo('aluno', 'checkout04-pagina@kofi.test');
    const cacd = await idDoCacd();
    await obterPrisma().usuarios.update({ where: { id: usuarioId }, data: { concurso_escolhido_id: cacd } });

    expect(html(await abrirInicio(cookie))).toMatch(/Tela Inicial/);
    expect(await abrirEscolha(cookie)).toEqual({ redirect: '/inicio' });
    // Um segundo concurso ativo não muda nada para quem já escolheu.
    await obterPrisma().concursos.update({ where: { sigla: 'TJSP_ESCREVENTE' }, data: { status: 'ativo' } });
    expect(html(await abrirInicio(cookie))).toMatch(/Tela Inicial/);
    expect(await concursoDe(usuarioId)).toBe(cacd);
  });

  it('CHECKOUT-05 sem concurso ativo, /concurso mostra "Nenhum concurso disponível no momento." e nenhum botão', async () => {
    await obterPrisma().concursos.updateMany({ data: { status: 'inativo' } });
    const { cookie } = await entrarComo('aluno', 'checkout05-pagina@kofi.test');

    expect(await abrirInicio(cookie)).toEqual({ redirect: '/concurso' });
    const pagina = html(await abrirEscolha(cookie));
    expect(pagina).toContain('Nenhum concurso disponível no momento.');
    expect(pagina).not.toContain('<button');
  });
});
