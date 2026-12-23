import { formatarDataHora } from '@kofi/core';
import { CabecalhoPagina } from '@kofi/ui';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { acessoDaArea } from '../../../../servidor/acesso/decidir-acesso-pagina';
import { listarAdmins } from '../../../../servidor/admins/listar-admins';
import { ModalConvidarAdmin } from './modal-convidar-admin';
import { type LinhaAdmins, TabelaAdmins } from './tabela-admins';

/** Administradores: admins e convites pendentes, na ordem da consulta (ADMAUTH-30). */
export default async function PaginaAdmins() {
  const acesso = await acessoDaArea('admin', await headers());
  if (acesso.tipo === 'redirecionar') redirect(acesso.para);
  const { admins, convites } = await listarAdmins();

  // As datas saem formatadas do servidor, em horário de Brasília.
  const linhas: LinhaAdmins[] = [
    ...admins.map((admin) => ({
      tipo: 'admin' as const,
      id: admin.id,
      nome: admin.nome,
      email: admin.email,
      ativo: admin.ativo,
      data: admin.ultimoLoginEm ? formatarDataHora(admin.ultimoLoginEm) : 'Nunca',
    })),
    ...convites.map((convite) => ({
      tipo: 'convite' as const,
      id: convite.id,
      email: convite.email,
      data: `Expira em ${formatarDataHora(convite.expiraEm)}`,
    })),
  ];

  return (
    <div className="flex flex-col gap-6">
      <CabecalhoPagina titulo="Administradores" acoes={<ModalConvidarAdmin />} />
      <TabelaAdmins linhas={linhas} meuId={acesso.sessao.user.id} />
    </div>
  );
}
