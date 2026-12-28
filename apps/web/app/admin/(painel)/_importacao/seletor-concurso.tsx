'use client';

import { CampoSelecao, Formulario } from '@kofi/ui';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';

type PropsSeletor = {
  concursos: { valor: string; rotulo: string }[];
  concursoId: string;
  /** A página, que a troca recarrega com `?concurso=`, sem os filtros da lista. */
  rotaPagina: string;
};

/**
 * O campo "Concurso" do topo das páginas do Admin por concurso: as de importação (ADMIMP-05) e a de planos (PLANOS-01). Quem usa o monta com `key={concursoId}`,
 * para o campo seguir o concurso da URL.
 */
export function SeletorConcurso({ concursos, concursoId, rotaPagina }: PropsSeletor) {
  const router = useRouter();
  const form = useForm<{ concursoId: string }>({ defaultValues: { concursoId } });
  return (
    <Formulario form={form} aoEnviar={() => undefined}>
      <CampoSelecao
        nome="concursoId"
        rotulo="Concurso"
        opcoes={concursos}
        aoMudar={(id) => router.replace(`${rotaPagina}?concurso=${encodeURIComponent(id)}`)}
      />
    </Formulario>
  );
}
