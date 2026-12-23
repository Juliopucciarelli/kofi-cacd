'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { PedirRedefinicaoReq } from '@kofi/contracts';
import { Aviso, Botao, CampoTexto, Formulario, SUCESSOS } from '@kofi/ui';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { apiCliente } from '../../../../cliente/api-cliente';
import { AvisoDoErro } from '../_componentes/aviso-do-erro';
import { LinkVoltarAoLogin } from '../_componentes/link-voltar-ao-login';

const RespostaPedido = z.object({});

/** Pede o link de redefinição. A resposta é a mesma para qualquer e-mail (ADMAUTH-24). */
export function FormularioPedirRedefinicao() {
  const [estado, setEstado] = useState<{ tipo: 'enviado' } | { tipo: 'erro'; erro: unknown } | null>(null);
  const form = useForm<PedirRedefinicaoReq>({
    resolver: zodResolver(PedirRedefinicaoReq),
    mode: 'onTouched',
    defaultValues: { email: '' },
  });

  const pedir = async ({ email }: PedirRedefinicaoReq) => {
    setEstado(null);
    try {
      await apiCliente('/api/auth/request-password-reset', {
        metodo: 'POST',
        corpo: { email, redirectTo: '/admin/redefinir-senha' },
        esquema: RespostaPedido,
      });
      setEstado({ tipo: 'enviado' });
    } catch (erro) {
      setEstado({ tipo: 'erro', erro });
    }
  };

  const enviando = form.formState.isSubmitting;
  return (
    <div className="flex flex-col gap-4">
      {estado?.tipo === 'enviado' && (
        <Aviso tipo="sucesso" titulo={SUCESSOS.pedido_redefinicao_enviado.texto}>
          {null}
        </Aviso>
      )}
      {estado?.tipo === 'erro' && <AvisoDoErro erro={estado.erro} />}
      <Formulario form={form} aoEnviar={pedir}>
        <CampoTexto nome="email" rotulo="E-mail" tipo="email" autoComplete="username" />
        <Botao variante="primario" type="submit" carregando={enviando}>
          {enviando ? 'Enviando…' : 'Enviar link'}
        </Botao>
      </Formulario>
      <LinkVoltarAoLogin />
    </div>
  );
}
