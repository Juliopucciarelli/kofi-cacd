'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { EntrarAdminReq } from '@kofi/contracts';
import { Aviso, Botao, CampoTexto, Formulario, mensagemDoErro } from '@kofi/ui';
import { LoaderCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { apiCliente } from '../../../../cliente/api-cliente';

// O corpo de sucesso do Better Auth não é usado: a sessão vai no cookie.
const RespostaLogin = z.object({});

/** E-mail e senha do Admin, enviados ao Better Auth (ADMAUTH-02, ADMAUTH-03, ADMAUTH-13 a ADMAUTH-15). */
export function FormularioEntrar() {
  const router = useRouter();
  const [erro, setErro] = useState<unknown>(null);
  const form = useForm<EntrarAdminReq>({
    resolver: zodResolver(EntrarAdminReq),
    mode: 'onTouched',
    defaultValues: { email: '', senha: '' },
  });

  const entrar = async ({ email, senha }: EntrarAdminReq) => {
    setErro(null);
    try {
      await apiCliente('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email, password: senha }, esquema: RespostaLogin });
      router.replace('/admin');
    } catch (falha) {
      setErro(falha);
    }
  };

  const enviando = form.formState.isSubmitting;
  return (
    <div className="flex flex-col gap-4">
      {erro !== null && (
        <Aviso tipo="perigo" titulo={mensagemDoErro(erro).texto}>
          {null}
        </Aviso>
      )}
      <Formulario form={form} aoEnviar={entrar}>
        <CampoTexto nome="email" rotulo="E-mail" tipo="email" autoComplete="username" />
        <CampoTexto nome="senha" rotulo="Senha" tipo="password" autoComplete="current-password" />
        <Botao variante="primario" type="submit" disabled={enviando} aria-busy={enviando}>
          {enviando && <LoaderCircle aria-hidden strokeWidth={1.75} className="size-5 animate-spin" />}
          {enviando ? 'Entrando…' : 'Entrar'}
        </Botao>
      </Formulario>
      <Link href="/admin/redefinir-senha" className="self-start text-corpo font-semibold text-primaria underline">
        Esqueci a senha
      </Link>
    </div>
  );
}
