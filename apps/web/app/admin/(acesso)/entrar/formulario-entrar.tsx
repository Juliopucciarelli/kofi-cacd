'use client';

import { EntrarAdminReq } from '@kofi/contracts';
import { Botao, CampoTexto, Formulario } from '@kofi/ui';
import Link from 'next/link';
import { z } from 'zod';
import { apiCliente } from '../../../../cliente/api-cliente';
import { AvisoDoErro } from '../_componentes/aviso-do-erro';
import { useEnvioDeAcesso } from '../_componentes/use-envio-de-acesso';

// O corpo de sucesso do Better Auth não é usado: a sessão vai no cookie.
const RespostaLogin = z.object({});

/** E-mail e senha do Admin, enviados ao Better Auth (ADMAUTH-02, ADMAUTH-03, ADMAUTH-13 a ADMAUTH-15). */
export function FormularioEntrar() {
  const { form, erro, enviar, enviando } = useEnvioDeAcesso(EntrarAdminReq, { email: '', senha: '' }, async ({ email, senha }) => {
    await apiCliente('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email, password: senha }, esquema: RespostaLogin });
    return '/admin';
  });

  return (
    <div className="flex flex-col gap-4">
      {erro !== null && <AvisoDoErro erro={erro} />}
      <Formulario form={form} aoEnviar={enviar}>
        <CampoTexto nome="email" rotulo="E-mail" tipo="email" autoComplete="username" />
        <CampoTexto nome="senha" rotulo="Senha" tipo="password" autoComplete="current-password" />
        <Botao variante="primario" type="submit" carregando={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </Botao>
      </Formulario>
      <Link href="/admin/redefinir-senha" className="self-start text-corpo font-semibold text-primaria underline">
        Esqueci a senha
      </Link>
    </div>
  );
}
