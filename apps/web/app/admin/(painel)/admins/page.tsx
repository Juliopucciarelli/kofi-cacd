import { ModalConvidarAdmin } from './modal-convidar-admin';

/** Administradores. A lista e as ações de desativar e reativar entram na S7 (ADMAUTH-30 a ADMAUTH-34). */
export default function PaginaAdmins() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-secao font-semibold text-texto">Administradores</h1>
      <ModalConvidarAdmin />
    </div>
  );
}
