import { Suspense } from 'react';
import { AvisoDoMotivo } from './_publico/aviso-do-motivo';

export default function PaginaInicial() {
  return (
    <main>
      <Suspense>
        <AvisoDoMotivo />
      </Suspense>
      <h1>Kofi CACD</h1>
    </main>
  );
}
