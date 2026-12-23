import Link from 'next/link';

/** Volta da redefinição de senha para /admin/entrar. */
export function LinkVoltarAoLogin() {
  return (
    <Link href="/admin/entrar" className="self-start text-corpo font-semibold text-primaria underline">
      Voltar ao login
    </Link>
  );
}
