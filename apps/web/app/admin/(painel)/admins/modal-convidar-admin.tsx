'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ConvidarAdminReq, ConviteCriadoRes } from '@kofi/contracts';
import { Botao, CampoTexto, chaveDoErro, Formulario, Modal, useFeedback } from '@kofi/ui';
import { LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { apiCliente } from '../../../../cliente/api-cliente';

/** "Convidar administrador": um campo de e-mail num modal (ADMAUTH-17, ADMAUTH-22, ADMAUTH-42, ADMAUTH-49, ADMAUTH-50). */
export function ModalConvidarAdmin() {
  const router = useRouter();
  const feedback = useFeedback();
  const [aberto, setAberto] = useState(false);
  const form = useForm<ConvidarAdminReq>({
    resolver: zodResolver(ConvidarAdminReq),
    mode: 'onTouched',
    defaultValues: { email: '' },
  });

  const mudar = (abrir: boolean) => {
    if (!abrir) form.reset();
    setAberto(abrir);
  };

  const convidar = async (entrada: ConvidarAdminReq) => {
    try {
      const { email } = await apiCliente('/api/v1/admin/convites', { metodo: 'POST', corpo: entrada, esquema: ConviteCriadoRes });
      feedback.sucesso('convite_enviado', { valores: { email } });
      mudar(false);
      router.refresh();
    } catch (erro) {
      feedback.erro(chaveDoErro(erro));
    }
  };

  const enviando = form.formState.isSubmitting;
  return (
    <>
      <Botao variante="primario" onClick={() => mudar(true)}>
        Convidar administrador
      </Botao>
      <Modal aberto={aberto} aoMudar={mudar} titulo="Convidar administrador">
        <Formulario form={form} aoEnviar={convidar}>
          <CampoTexto nome="email" rotulo="E-mail" tipo="email" autoComplete="off" />
          <div className="flex justify-end gap-2">
            <Botao variante="secundario" type="button" onClick={() => mudar(false)}>
              Cancelar
            </Botao>
            <Botao variante="primario" type="submit" disabled={enviando} aria-busy={enviando}>
              {enviando && <LoaderCircle aria-hidden strokeWidth={1.75} className="size-5 animate-spin" />}
              {enviando ? 'Enviando…' : 'Enviar convite'}
            </Botao>
          </div>
        </Formulario>
      </Modal>
    </>
  );
}
