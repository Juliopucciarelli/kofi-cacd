'use client';

import { ConcursoEscolhidoRes } from '@kofi/contracts';
import { Botao, chaveDoErro, useFeedback } from '@kofi/ui';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { apiCliente } from '../../../cliente/api-cliente';

/** Um botão por concurso ativo; um clique grava a escolha e leva à Tela Inicial (CHECKOUT-03, CHECKOUT-05). */
export function ListaConcursos({ concursos }: { concursos: readonly { id: string; nome: string }[] }) {
  const router = useRouter();
  const feedback = useFeedback();
  const [gravando, setGravando] = useState<string | null>(null);

  if (concursos.length === 0) return <p className="text-corpo text-texto-secundario">Nenhum concurso disponível no momento.</p>;

  const escolher = async (concursoId: string) => {
    setGravando(concursoId);
    try {
      await apiCliente('/api/v1/concurso', { metodo: 'POST', corpo: { concursoId }, esquema: ConcursoEscolhidoRes });
      router.replace('/inicio');
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
      setGravando(null);
    }
  };

  return (
    <ul className="flex flex-col gap-3">
      {concursos.map((concurso) => (
        <li key={concurso.id}>
          <Botao variante="secundario" className="w-full justify-start text-left" disabled={gravando !== null} carregando={gravando === concurso.id} onClick={() => escolher(concurso.id)}>
            {concurso.nome}
          </Botao>
        </li>
      ))}
    </ul>
  );
}
