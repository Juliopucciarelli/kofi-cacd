'use client';

import { AceitarConviteReq, ConviteAceitoRes } from '@kofi/contracts';
import { Botao, CampoTexto, chaveDoErro, Formulario } from '@kofi/ui';
import { z } from 'zod';
import { apiCliente } from '../../../../../cliente/api-cliente';
import { AvisoDoErro } from '../../_componentes/aviso-do-erro';
import { useEnvioDeAcesso } from '../../_componentes/use-envio-de-acesso';

const RespostaLogin = z.object({});

/**
 * Nome, senha e confirmação. Depois do aceite, entra com o login normal e abre /admin (ADMAUTH-20,
 * design.md, Tech Decisions). Convite que deixou de valer no meio do caminho tira o formulário (ADMAUTH-48).
 */
export function FormularioAceitarConvite({ token, email }: { token: string; email: string }) {
  const { form, erro, enviar, enviando } = useEnvioDeAcesso(
    AceitarConviteReq,
    { token, nome: '', senha: '', confirmacao: '' },
    async (entrada) => {
      const aceito = await apiCliente('/api/v1/admin/convites/aceitar', { metodo: 'POST', corpo: entrada, esquema: ConviteAceitoRes });
      await apiCliente('/api/auth/sign-in/email', { metodo: 'POST', corpo: { email: aceito.email, password: entrada.senha }, esquema: RespostaLogin });
      return '/admin';
    },
  );

  if (chaveDoErro(erro) === 'convite_invalido') return <AvisoDoErro erro={erro} />;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-corpo text-texto-secundario">
        Convite para <strong className="font-semibold text-texto">{email}</strong>
      </p>
      {erro !== null && <AvisoDoErro erro={erro} />}
      <Formulario form={form} aoEnviar={enviar}>
        <CampoTexto nome="nome" rotulo="Nome" autoComplete="name" />
        <CampoTexto nome="senha" rotulo="Senha" tipo="password" autoComplete="new-password" />
        <CampoTexto nome="confirmacao" rotulo="Confirme a senha" tipo="password" autoComplete="new-password" />
        <Botao variante="primario" type="submit" carregando={enviando}>
          {enviando ? 'Criando conta…' : 'Criar conta'}
        </Botao>
      </Formulario>
    </div>
  );
}
