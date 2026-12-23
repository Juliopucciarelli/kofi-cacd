import { type AdminDaLista, type ConvitePendente, listarAdminsEConvitesPendentes } from '@kofi/db';

export type ListaAdmins = { admins: AdminDaLista[]; convites: ConvitePendente[] };

/** A lista de "Administradores": a ordem vem da consulta (ADMAUTH-30). */
export function listarAdmins(agora = new Date()): Promise<ListaAdmins> {
  return listarAdminsEConvitesPendentes(agora);
}
