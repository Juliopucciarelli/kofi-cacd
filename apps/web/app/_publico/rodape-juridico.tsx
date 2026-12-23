import Link from 'next/link';

const LINKS = [
  { href: '/termos', texto: 'Termos de Uso' },
  { href: '/privacidade', texto: 'Política de Privacidade' },
  { href: '/reembolso', texto: 'Política de Reembolso' },
] as const;

/** Rodapé das páginas públicas com os três documentos jurídicos (AUTH-01, AUTH-20). */
export function RodapeJuridico() {
  return (
    <footer>
      <nav aria-label="Documentos jurídicos" className="flex flex-wrap justify-center gap-x-6">
        {LINKS.map(({ href, texto }) => (
          <Link key={href} href={href} className="inline-flex min-h-11 items-center text-meta text-texto-secundario underline">
            {texto}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
