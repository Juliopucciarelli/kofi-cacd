'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { type ApostilaRes, ApostilaRes as EsquemaApostila, CriarApostilaReq, EditarApostilaReq } from '@kofi/contracts';
import { Botao, CampoRadio, CampoSelecao, CampoTexto, CampoTextoLongo, chaveDoErro, Formulario, MENSAGENS, useFeedback } from '@kofi/ui';
import { useRouter } from 'next/navigation';
import { type FieldValues, type Path, type UseFormReturn, useForm } from 'react-hook-form';
import { apiCliente } from '../../../../cliente/api-cliente';
import { STATUS, TRILHAS } from './rotulos';

// Erros do servidor que pertencem a um campo; os outros vão para o aviso da página.
const CAMPO_DO_ERRO: Readonly<Record<string, string>> = {
  apostila_sem_titulo: 'corpoMd',
  apostila_fora_utf8: 'corpoMd',
  apostila_caractere_nulo: 'corpoMd',
  apostila_ja_existe: 'subtopicoId',
};

/** Envia o formulário; na volta, a mensagem de sucesso e a lista do concurso, ou o erro no campo dele. */
function useEnvioDaApostila<T extends FieldValues>(form: UseFormReturn<T>, enviar: (dados: T) => Promise<ApostilaRes>, sucesso: 'apostila_criada' | 'apostila_salva') {
  const router = useRouter();
  const feedback = useFeedback();
  return async (dados: T) => {
    try {
      const apostila = await enviar(dados);
      feedback.sucesso(sucesso, { valores: { codigo: apostila.codigo } });
      router.push(`/admin/conteudos?concurso=${apostila.concursoId}`);
      router.refresh();
    } catch (erro) {
      const chave = chaveDoErro(erro);
      const campo = CAMPO_DO_ERRO[chave];
      if (campo) form.setError(campo as Path<T>, { message: MENSAGENS[chave].texto }, { shouldFocus: true });
      else feedback.erro(chave);
    }
  };
}

function Rodape({ enviando, rotulo, voltar }: { enviando: boolean; rotulo: string; voltar: string }) {
  const router = useRouter();
  return (
    <div className="flex justify-end gap-2">
      <Botao variante="secundario" onClick={() => router.push(voltar)}>
        Cancelar
      </Botao>
      <Botao variante="primario" type="submit" carregando={enviando}>
        {enviando ? 'Salvando…' : rotulo}
      </Botao>
    </div>
  );
}

type PropsNova = { concursoId: string; subtopicos: { id: string; codigo: string; nome: string }[] };

/** "Nova apostila": subtópico, trilha e Markdown; código, título e duração saem do Markdown (CONTEUDO-18). */
export function FormularioNovaApostila({ concursoId, subtopicos }: PropsNova) {
  const form = useForm<CriarApostilaReq>({
    resolver: zodResolver(CriarApostilaReq),
    mode: 'onTouched',
    defaultValues: { concursoId, subtopicoId: '', trilha: 'iniciante', corpoMd: '' },
  });
  const criar = useEnvioDaApostila(form, (corpo) => apiCliente('/api/v1/admin/conteudos', { metodo: 'POST', corpo, esquema: EsquemaApostila }), 'apostila_criada');
  return (
    <Formulario form={form} aoEnviar={criar} className="flex max-w-3xl flex-col gap-6">
      <CampoSelecao
        nome="subtopicoId"
        rotulo="Subtópico"
        comBusca
        textoNenhuma="Escolha o subtópico"
        opcoes={subtopicos.map(({ id, codigo, nome }) => ({ valor: id, rotulo: `${codigo} · ${nome}` }))}
      />
      <CampoRadio nome="trilha" rotulo="Trilha" opcoes={TRILHAS} />
      <CampoTextoLongo nome="corpoMd" rotulo="Markdown da apostila (a primeira linha é o título: # Título)" linhas={20} monoespacado />
      <Rodape enviando={form.formState.isSubmitting} rotulo="Criar apostila" voltar={`/admin/conteudos?concurso=${concursoId}`} />
    </Formulario>
  );
}

/** "Editar apostila": título, duração, status e Markdown; mudar o Markdown sobe a versão (CONTEUDO-19). */
export function FormularioEditarApostila({ apostila }: { apostila: ApostilaRes }) {
  const form = useForm<EditarApostilaReq>({
    resolver: zodResolver(EditarApostilaReq),
    mode: 'onTouched',
    defaultValues: { titulo: apostila.titulo, duracaoMin: apostila.duracaoMin, status: apostila.status, corpoMd: apostila.corpoMd },
  });
  const salvar = useEnvioDaApostila(
    form,
    (corpo) => apiCliente(`/api/v1/admin/conteudos/${apostila.id}`, { metodo: 'PATCH', corpo, esquema: EsquemaApostila }),
    'apostila_salva',
  );
  return (
    <Formulario form={form} aoEnviar={salvar} className="flex max-w-3xl flex-col gap-6">
      <CampoTexto nome="titulo" rotulo="Título" />
      <CampoTexto nome="duracaoMin" rotulo="Duração (minutos)" tipo="number" />
      <CampoRadio nome="status" rotulo="Status" opcoes={STATUS} />
      <CampoTextoLongo nome="corpoMd" rotulo="Markdown da apostila" linhas={20} monoespacado />
      <Rodape enviando={form.formState.isSubmitting} rotulo="Salvar" voltar={`/admin/conteudos?concurso=${apostila.concursoId}`} />
    </Formulario>
  );
}
