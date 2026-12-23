'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AceitarConviteReq, ConviteAceitoRes } from '@kofi/contracts';
import { Aviso, Botao, CampoTexto, chaveDoErro, Formulario, mensagemDoErro } from '@kofi/ui';
import { LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { apiCliente } from '../../../../../cliente/api-cliente';

const RespostaLogin = z.object({});

/**
 * Nome, senha e confirmação. Depois do aceite, entra com o login normal e abre /admin (ADMAUTH-20,
 * design.md, Tech Decisions). Convite que deixou de valer no meio do caminho tira o formulário (ADMAUTH-48).
 */
export function FormularioAceitarConvite({ token, email }: { token: string; email: string }) {
  const router = useRouter();
  const [erro, setErro] = useState<unknown>(null);
  const form = useForm<AceitarConviteReq>({
    resolver: zodResolver(AceitarConviteReq),
    mode: 'onTouched',
    defaultValues: { token, nome: '', senha: '', confirmacao: '' },
  });

  const aceitar = async (entrada: AceitarConviteReq) => {
    setErro(null);
    try {
      const aceito = await apiCliente('/api/v1/admin/convites/aceitar', { metodo: 'POST', corpo: entrada, esquema: ConviteAceitoRes });
      await apiCliente('/api/auth/sign-in/email', {
        metodo: 'POST',
        corpo: { email: aceito.email, password: entrada.senha },
        esquema: RespostaLogin,
      });
      router.replace('/admin');
    } catch (falha) {
      setErro(falha);
    }
  };

  if (chaveDoErro(erro) === 'convite_invalido') {
    return (
      <Aviso tipo="perigo" titulo={mensagemDoErro(erro).texto}>
        {null}
      </Aviso>
    );
  }

  const enviando = form.formState.isSubmitting;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-corpo text-texto-secundario">
        Convite para <strong className="font-semibold text-texto">{email}</strong>
      </p>
      {erro !== null && (
        <Aviso tipo="perigo" titulo={mensagemDoErro(erro).texto}>
          {null}
        </Aviso>
      )}
      <Formulario form={form} aoEnviar={aceitar}>
        <CampoTexto nome="nome" rotulo="Nome" autoComplete="name" />
        <CampoTexto nome="senha" rotulo="Senha" tipo="password" autoComplete="new-password" />
        <CampoTexto nome="confirmacao" rotulo="Confirme a senha" tipo="password" autoComplete="new-password" />
        <Botao variante="primario" type="submit" disabled={enviando} aria-busy={enviando}>
          {enviando && <LoaderCircle aria-hidden strokeWidth={1.75} className="size-5 animate-spin" />}
          {enviando ? 'Criando conta…' : 'Criar conta'}
        </Botao>
      </Formulario>
    </div>
  );
}
