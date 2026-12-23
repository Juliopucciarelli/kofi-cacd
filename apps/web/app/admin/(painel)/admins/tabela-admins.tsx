'use client';

import { AdminAlteradoRes } from '@kofi/contracts';
import { chaveDoErro, type ColunaTabela, MenuAcoes, ModalConfirmacao, Selo, TabelaDados, useFeedback } from '@kofi/ui';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { apiCliente } from '../../../../cliente/api-cliente';

export type LinhaAdmins =
  | { tipo: 'admin'; id: string; nome: string; email: string; ativo: boolean; data: string }
  | { tipo: 'convite'; id: string; email: string; data: string };

type LinhaAdmin = Extract<LinhaAdmins, { tipo: 'admin' }>;

type Alteracao = { admin: LinhaAdmin; acao: 'desativar' | 'reativar' };

const TEXTOS = {
  desativar: { titulo: 'Desativar administrador', rotulo: 'Desativar', sucesso: 'admin_desativado' },
  reativar: { titulo: 'Reativar administrador', rotulo: 'Reativar', sucesso: 'admin_reativado' },
} as const;

function situacao(linha: LinhaAdmins) {
  if (linha.tipo === 'convite') return <Selo variante="aviso">Convite pendente</Selo>;
  return linha.ativo ? <Selo variante="sucesso">Ativo</Selo> : <Selo variante="neutro">Desativado</Selo>;
}

/**
 * Lista de "Administradores" com Desativar e Reativar por linha, sempre depois da confirmação com o nome
 * (ADMAUTH-30 a ADMAUTH-32, ADMAUTH-52). Quem desativa a própria conta perde a sessão e vai ao login (ADMAUTH-51).
 */
export function TabelaAdmins({ linhas, meuId }: { linhas: LinhaAdmins[]; meuId: string }) {
  const router = useRouter();
  const feedback = useFeedback();
  const [alteracao, setAlteracao] = useState<Alteracao | null>(null);

  const confirmar = async () => {
    if (!alteracao) return;
    const { admin, acao } = alteracao;
    try {
      await apiCliente(`/api/v1/admin/admins/${admin.id}/${acao}`, { metodo: 'POST', esquema: AdminAlteradoRes });
      setAlteracao(null);
      if (acao === 'desativar' && admin.id === meuId) {
        router.replace('/admin/entrar');
        return;
      }
      feedback.sucesso(TEXTOS[acao].sucesso, { valores: { nome: admin.nome } });
      router.refresh();
    } catch (erro) {
      setAlteracao(null);
      feedback.erro(chaveDoErro(erro));
    }
  };

  const colunas = useMemo<ColunaTabela<LinhaAdmins>[]>(() => [
    { id: 'nome', titulo: 'Nome', celula: (linha) => (linha.tipo === 'admin' ? linha.nome : '—') },
    { id: 'email', titulo: 'E-mail', celula: (linha) => linha.email },
    { id: 'situacao', titulo: 'Situação', celula: situacao },
    { id: 'data', titulo: 'Último acesso', celula: (linha) => linha.data },
    {
      id: 'acoes',
      titulo: 'Ações',
      celula: (linha) => {
        if (linha.tipo !== 'admin') return null;
        const acao = linha.ativo ? 'desativar' : 'reativar';
        return (
          <MenuAcoes
            rotulo={`Ações de ${linha.nome}`}
            acoes={[{ rotulo: TEXTOS[acao].rotulo, aoEscolher: () => setAlteracao({ admin: linha, acao }) }]}
          />
        );
      },
    },
  ], []);

  return (
    <>
      <TabelaDados rotulo="Administradores" colunas={colunas} linhas={linhas} chaveDaLinha={(linha) => `${linha.tipo}-${linha.id}`} />
      {alteracao && (
        <ModalConfirmacao
          aberto
          aoMudar={(abrir) => !abrir && setAlteracao(null)}
          titulo={TEXTOS[alteracao.acao].titulo}
          descricao={`${TEXTOS[alteracao.acao].rotulo} ${alteracao.admin.nome}?`}
          rotuloConfirmar={TEXTOS[alteracao.acao].rotulo}
          aoConfirmar={confirmar}
        />
      )}
    </>
  );
}
