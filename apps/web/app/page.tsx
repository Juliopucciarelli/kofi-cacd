import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { AvisoDeEntrada } from './_publico/aviso-de-entrada';
import { AvisoDoMotivo } from './_publico/aviso-do-motivo';
import { BotaoGoogle } from './_publico/botao-google';
import { RodapeJuridico } from './_publico/rodape-juridico';

// Alvo de toque de 44px mesmo dentro do texto (AUTH-23).
const classeLinkLegal = 'inline-flex min-h-11 items-center font-semibold text-primaria underline';

/**
 * Entrada do aluno (AUTH-01): botão do Google com o aviso legal da REQ-001 e o rodapé jurídico. Quem já
 * entrou não chega aqui: o proxy manda para a página inicial da própria área (AUTH-10).
 */
export default function PaginaInicial() {
  return (
    <main id="conteudo" className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-fundo-sutil p-6 max-md:p-4">
      <Image src="/marca/kofi-concursos-horizontal.png" alt="Kofi Concursos" width={436} height={104} priority className="h-10 w-auto dark:hidden" />
      <Image src="/marca/kofi-concursos-horizontal_dark.png" alt="" width={436} height={104} priority className="hidden h-10 w-auto dark:block" />
      <div className="flex w-full max-w-md flex-col gap-4 rounded-cartao border border-borda bg-fundo p-8 max-md:p-6">
        <Suspense>
          <AvisoDoMotivo />
          <AvisoDeEntrada />
        </Suspense>
        <h1 className="text-secao font-semibold text-texto">Entre na sua conta</h1>
        <p className="text-corpo text-texto-secundario">
          Sem cobrança no cadastro: explore gratuitamente a plataforma por dentro e só assine quando quiser destravar os módulos completos.
        </p>
        <BotaoGoogle />
        <p className="text-meta text-texto-secundario">
          Ao continuar, você concorda com nossos{' '}
          <Link href="/termos" className={classeLinkLegal}>
            Termos de Uso
          </Link>{' '}
          e{' '}
          <Link href="/privacidade" className={classeLinkLegal}>
            Política de Privacidade
          </Link>
        </p>
      </div>
      <RodapeJuridico />
    </main>
  );
}
