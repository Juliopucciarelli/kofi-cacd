'use client';

import { NovaSenhaReq } from '@kofi/contracts';
import { Botao, CampoTexto, chaveDoErro, Formulario } from '@kofi/ui';
import { z } from 'zod';
import { apiCliente } from '../../../../cliente/api-cliente';
import { AvisoDoErro } from '../_componentes/aviso-do-erro';
import { useEnvioDeAcesso } from '../_componentes/use-envio-de-acesso';

const RespostaTroca = z.object({});

/**
 * Senha nova pelo link. Deu certo: abre /admin/entrar com o aviso de senha redefinida (ADMAUTH-27).
 * Link que não vale mais tira o formulário (ADMAUTH-28).
 */
export function FormularioNovaSenha({ token }: { token: string }) {
  const { form, erro, enviar, enviando } = useEnvioDeAcesso(NovaSenhaReq, { senha: '', confirmacao: '' }, async ({ senha }) => {
    await apiCliente('/api/auth/reset-password', { metodo: 'POST', corpo: { newPassword: senha, token }, esquema: RespostaTroca });
    return '/admin/entrar?redefinida=1';
  });

  if (chaveDoErro(erro) === 'link_invalido') return <AvisoDoErro erro={erro} />;

  return (
    <Formulario form={form} aoEnviar={enviar}>
      {erro !== null && <AvisoDoErro erro={erro} />}
      <CampoTexto nome="senha" rotulo="Senha nova" tipo="password" autoComplete="new-password" />
      <CampoTexto nome="confirmacao" rotulo="Confirme a senha nova" tipo="password" autoComplete="new-password" />
      <Botao variante="primario" type="submit" carregando={enviando}>
        {enviando ? 'Salvando…' : 'Salvar senha nova'}
      </Botao>
    </Formulario>
  );
}
