'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { ErroApi } from './api-cliente';

/** Só a falha de rede ganha uma nova tentativa; erro do servidor não muda ao repetir (CASCA-41). */
export function criarClienteDados(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: (falhas, erro) => erro instanceof ErroApi && erro.codigo === 'falha_rede' && falhas < 1 },
    },
  });
}

export function ProvedorDados({ children }: { children: ReactNode }) {
  const [cliente] = useState(criarClienteDados);
  return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>;
}
