--
-- PostgreSQL database dump
--

-- Dumped from database version 17.5
-- Dumped by pg_dump version 17.5

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: unaccent; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;


--
-- Name: categoria_origem_questao; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.categoria_origem_questao AS ENUM (
    'cacd_oficial',
    'mesma_banca',
    'inedita'
);


--
-- Name: classificacao_questao; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.classificacao_questao AS ENUM (
    'nuclear_direta',
    'aprofundamento',
    'fronteira_transversal'
);


--
-- Name: escopo_fase_assunto; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.escopo_fase_assunto AS ENUM (
    '1a_fase_tps',
    '2a_fase_exclusiva',
    '1a_e_2a_fase'
);


--
-- Name: meio_pagamento; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.meio_pagamento AS ENUM (
    'pix',
    'cartao_credito',
    'cortesia'
);


--
-- Name: modo_tela_inicial; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.modo_tela_inicial AS ENUM (
    'descoberta',
    'rotina'
);


--
-- Name: organizacao_cronograma; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.organizacao_cronograma AS ENUM (
    'ordem_edital',
    'faixas_incidencia'
);


--
-- Name: origem_erro_caderno; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.origem_erro_caderno AS ENUM (
    'treino',
    'simulado',
    'simulado_retroativo'
);


--
-- Name: origem_nota_caderno; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.origem_nota_caderno AS ENUM (
    'apostila',
    'questao',
    'atualidades',
    'livre'
);


--
-- Name: papel_usuario; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.papel_usuario AS ENUM (
    'aluno',
    'admin'
);


--
-- Name: severidade_alerta; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.severidade_alerta AS ENUM (
    'informativo',
    'importante',
    'critico'
);


--
-- Name: status_assinatura; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.status_assinatura AS ENUM (
    'pendente',
    'ativa',
    'cancelada_arrependimento',
    'cancelada_admin',
    'expirada'
);


--
-- Name: status_concurso; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.status_concurso AS ENUM (
    'rascunho',
    'ativo',
    'inativo'
);


--
-- Name: status_conhecimento; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.status_conhecimento AS ENUM (
    'nao_concluido',
    'concluido'
);


--
-- Name: status_erro_caderno; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.status_erro_caderno AS ENUM (
    'pendente',
    'superado'
);


--
-- Name: status_pagamento; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.status_pagamento AS ENUM (
    'pendente',
    'confirmado',
    'recusado',
    'estornado',
    'chargeback'
);


--
-- Name: status_pedido_lgpd; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.status_pedido_lgpd AS ENUM (
    'aberto',
    'em_analise',
    'concluido',
    'recusado'
);


--
-- Name: status_publicacao; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.status_publicacao AS ENUM (
    'rascunho',
    'publicado',
    'arquivado'
);


--
-- Name: status_reporte_erro; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.status_reporte_erro AS ENUM (
    'aberto',
    'em_analise',
    'resolvido',
    'descartado'
);


--
-- Name: status_tarefa; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.status_tarefa AS ENUM (
    'pendente',
    'em_andamento',
    'concluida',
    'cancelada'
);


--
-- Name: tipo_pedido_lgpd; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.tipo_pedido_lgpd AS ENUM (
    'exportacao',
    'exclusao'
);


--
-- Name: tipo_produto_comercial; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.tipo_produto_comercial AS ENUM (
    'passaporte',
    'avulso_modulo',
    'avulso_simulado_unit'
);


--
-- Name: tipo_questao; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.tipo_questao AS ENUM (
    'certo_errado',
    'multipla_escolha'
);


--
-- Name: tipo_voucher; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.tipo_voucher AS ENUM (
    'valor_fixo',
    'percentual'
);


--
-- Name: trilha_estudo; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.trilha_estudo AS ENUM (
    'iniciante',
    'avancado'
);


--
-- Name: f_unaccent(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.f_unaccent(text) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
    AS $_$
    SELECT public.unaccent('public.unaccent', $1);
$_$;


--
-- Name: trg_set_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.trg_set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: agenda_ausencias; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.agenda_ausencias (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    data_inicio date NOT NULL,
    data_fim date NOT NULL,
    motivo character varying(140),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT agenda_ausencias_check CHECK ((data_fim >= data_inicio))
);


--
-- Name: ajuda_artigos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ajuda_artigos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    categoria_id uuid NOT NULL,
    slug character varying(120) NOT NULL,
    titulo character varying(220) NOT NULL,
    corpo_md text NOT NULL,
    publicado boolean DEFAULT true NOT NULL,
    ordem smallint DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: ajuda_categorias; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ajuda_categorias (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    slug character varying(80) NOT NULL,
    nome character varying(140) NOT NULL,
    ordem smallint DEFAULT 0 NOT NULL
);


--
-- Name: ajuda_votos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ajuda_votos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    artigo_id uuid NOT NULL,
    usuario_id uuid,
    util boolean NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: alerta_leituras; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alerta_leituras (
    alerta_id uuid NOT NULL,
    usuario_id uuid NOT NULL,
    lido_em timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: alerta_vinculos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alerta_vinculos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    alerta_id uuid NOT NULL,
    assunto_id uuid,
    questao_id uuid,
    CONSTRAINT ck_alerta_vinculo_alvo CHECK (((assunto_id IS NOT NULL) OR (questao_id IS NOT NULL)))
);


--
-- Name: alertas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alertas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    titulo character varying(220) NOT NULL,
    corpo_md text NOT NULL,
    severidade public.severidade_alerta DEFAULT 'importante'::public.severidade_alerta NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_por uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: assinaturas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.assinaturas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    plano_preco_id uuid NOT NULL,
    produto_codigo character varying(48) NOT NULL,
    escopo_extra character varying(32),
    status public.status_assinatura DEFAULT 'pendente'::public.status_assinatura NOT NULL,
    cortesia boolean DEFAULT false NOT NULL,
    motivo_cortesia text,
    concedida_por_admin_id uuid,
    inicio_em timestamp with time zone DEFAULT now() NOT NULL,
    fim_em timestamp with time zone NOT NULL,
    arrependimento_ate timestamp with time zone,
    cancelada_em timestamp with time zone,
    aviso_30d_enviado_em timestamp with time zone,
    aviso_7d_enviado_em timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: assuntos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.assuntos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    pai_id uuid,
    codigo character varying(64) NOT NULL,
    nivel_arvore smallint NOT NULL,
    ordem integer DEFAULT 0 NOT NULL,
    ordem_edital integer DEFAULT 0 NOT NULL,
    nome character varying(300) NOT NULL,
    codigo_edital_literal character varying(120),
    escopo_fase public.escopo_fase_assunto DEFAULT '1a_fase_tps'::public.escopo_fase_assunto NOT NULL,
    descritor_analitico text,
    fronteira_entra text,
    fronteira_exclui text,
    incidencia_2003_2018 integer DEFAULT 0 NOT NULL,
    incidencia_2024_2026 integer DEFAULT 0 NOT NULL,
    incidencia_discursivas integer DEFAULT 0 NOT NULL,
    incidencia_propria numeric(10,2) DEFAULT 0.00 NOT NULL,
    incidencia_indice_peso_total numeric(10,2) DEFAULT 0.00 NOT NULL,
    faixa_incidencia_ref character(1),
    alvo_acerto smallint DEFAULT 95 NOT NULL,
    min_respostas smallint DEFAULT 10 NOT NULL,
    janela smallint DEFAULT 20 NOT NULL,
    bibliografia_primaria_md text,
    ativo boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT assuntos_alvo_acerto_check CHECK (((alvo_acerto >= 1) AND (alvo_acerto <= 100))),
    CONSTRAINT assuntos_faixa_incidencia_ref_check CHECK (((faixa_incidencia_ref = ANY (ARRAY['A'::bpchar, 'B'::bpchar, 'C'::bpchar, 'D'::bpchar])) OR (faixa_incidencia_ref IS NULL))),
    CONSTRAINT assuntos_nivel_arvore_check CHECK (((nivel_arvore >= 1) AND (nivel_arvore <= 3)))
);


--
-- Name: atualidades_assuntos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.atualidades_assuntos (
    dossie_id uuid NOT NULL,
    assunto_id uuid NOT NULL
);


--
-- Name: atualidades_dossies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.atualidades_dossies (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    codigo character varying(80) NOT NULL,
    semana_ref date NOT NULL,
    titulo character varying(260) NOT NULL,
    resumo text NOT NULL,
    corpo_md text NOT NULL,
    fontes_json jsonb DEFAULT '[]'::jsonb NOT NULL,
    amostra_free boolean DEFAULT false NOT NULL,
    status public.status_publicacao DEFAULT 'rascunho'::public.status_publicacao NOT NULL,
    publicado_em timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: auditoria; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.auditoria (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ator_id uuid,
    acao character varying(80) NOT NULL,
    entidade character varying(64) NOT NULL,
    entidade_id uuid,
    antes_json jsonb,
    depois_json jsonb,
    ip_address character varying(64),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: bancas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bancas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    sigla character varying(40) NOT NULL,
    nome character varying(160) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: base_conhecimento; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.base_conhecimento (
    usuario_id uuid NOT NULL,
    assunto_id uuid NOT NULL,
    status public.status_conhecimento DEFAULT 'nao_concluido'::public.status_conhecimento NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: base_conhecimento_eventos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.base_conhecimento_eventos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    assunto_id uuid NOT NULL,
    status_anterior public.status_conhecimento NOT NULL,
    status_novo public.status_conhecimento NOT NULL,
    origem character varying(40) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: caderno_erros; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.caderno_erros (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    questao_id uuid NOT NULL,
    assunto_id uuid NOT NULL,
    origem_erro public.origem_erro_caderno DEFAULT 'treino'::public.origem_erro_caderno NOT NULL,
    qtd_erros integer DEFAULT 1 NOT NULL,
    status public.status_erro_caderno DEFAULT 'pendente'::public.status_erro_caderno NOT NULL,
    ultimo_erro_em timestamp with time zone DEFAULT now() NOT NULL,
    superado_em timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: caderno_notas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.caderno_notas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    assunto_id uuid NOT NULL,
    origem_tipo public.origem_nota_caderno DEFAULT 'livre'::public.origem_nota_caderno NOT NULL,
    origem_id uuid,
    trecho_selecionado text,
    ancora_posicao jsonb,
    texto_md text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: conclusoes_aula; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.conclusoes_aula (
    usuario_id uuid NOT NULL,
    conteudo_id uuid NOT NULL,
    concluido_em timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: concursos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.concursos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    sigla character varying(32) NOT NULL,
    nome character varying(160) NOT NULL,
    dominio character varying(160),
    status public.status_concurso DEFAULT 'rascunho'::public.status_concurso NOT NULL,
    peso_acerto_padrao numeric(4,2) DEFAULT 1.00 NOT NULL,
    peso_erro_padrao numeric(4,2) DEFAULT '-0.25'::numeric NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: configuracoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.configuracoes (
    chave character varying(120) NOT NULL,
    concurso_id uuid,
    valor_json jsonb NOT NULL,
    descricao text,
    updated_by uuid,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: consumo_free; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.consumo_free (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    recurso character varying(64) NOT NULL,
    recurso_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: contas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.contas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    provider_id character varying(64) NOT NULL,
    account_id character varying(255) NOT NULL,
    access_token text,
    refresh_token text,
    id_token text,
    access_token_expires_at timestamp with time zone,
    scope text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: conteudo_assuntos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.conteudo_assuntos (
    conteudo_id uuid NOT NULL,
    assunto_id uuid NOT NULL
);


--
-- Name: conteudos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.conteudos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    codigo character varying(80) NOT NULL,
    titulo character varying(300) NOT NULL,
    trilha public.trilha_estudo NOT NULL,
    duracao_estimada_min integer DEFAULT 90 NOT NULL,
    corpo_md text NOT NULL,
    amostra_free boolean DEFAULT false NOT NULL,
    status public.status_publicacao DEFAULT 'publicado'::public.status_publicacao NOT NULL,
    versao integer DEFAULT 1 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: cronogramas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cronogramas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    edital_id uuid,
    ativo boolean DEFAULT true NOT NULL,
    dias_semana smallint[] NOT NULL,
    trilha_tempo_ref public.trilha_estudo DEFAULT 'iniciante'::public.trilha_estudo NOT NULL,
    ritmo_mult numeric(3,2) DEFAULT 1.00 NOT NULL,
    horas_semana numeric(4,1) NOT NULL,
    data_inicio date DEFAULT CURRENT_DATE NOT NULL,
    data_final date NOT NULL,
    organizacao public.organizacao_cronograma DEFAULT 'ordem_edital'::public.organizacao_cronograma NOT NULL,
    folhas_selecionadas jsonb DEFAULT '[]'::jsonb NOT NULL,
    folhas_fora jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT cronogramas_dias_semana_check CHECK (((cardinality(dias_semana) >= 1) AND (cardinality(dias_semana) <= 7))),
    CONSTRAINT cronogramas_horas_semana_check CHECK (((horas_semana >= 4.0) AND (horas_semana <= 70.0))),
    CONSTRAINT cronogramas_ritmo_mult_check CHECK (((ritmo_mult >= 0.50) AND (ritmo_mult <= 2.00)))
);


--
-- Name: dados_fiscais_usuario; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dados_fiscais_usuario (
    usuario_id uuid NOT NULL,
    cpf_ciphertext text NOT NULL,
    cpf_hash_busca character(64) NOT NULL,
    nome_fiscal character varying(200) NOT NULL,
    cep character varying(16) NOT NULL,
    endereco_numero character varying(32) NOT NULL,
    telefone character varying(32),
    asaas_customer_id character varying(80),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: discursivas_questoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.discursivas_questoes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    codigo character varying(80) NOT NULL,
    ano smallint NOT NULL,
    banca character varying(64) NOT NULL,
    disciplina character varying(64) NOT NULL,
    rotulo_questao character varying(120) NOT NULL,
    tipo_tarefa character varying(80) NOT NULL,
    idioma_resposta character varying(24) DEFAULT 'pt-BR'::character varying NOT NULL,
    limite_oficial character varying(120),
    valor_pontos numeric(5,2) DEFAULT 100.00 NOT NULL,
    assunto_principal_id uuid,
    assuntos_secundarios_ids uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    enunciado_oficial_verbatim text NOT NULL,
    nota_atualizacao_2026 text,
    rubrica_analitica_nc jsonb NOT NULL,
    avaliacao_linguistica_banca jsonb NOT NULL,
    cinco_versoes_ancora jsonb NOT NULL,
    amostra_free boolean DEFAULT false NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: discursivas_submissoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.discursivas_submissoes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    discursiva_questao_id uuid NOT NULL,
    texto_resposta text NOT NULL,
    contagem_palavras integer DEFAULT 0 NOT NULL,
    nota_conteudo numeric(5,2),
    nota_linguistica numeric(5,2),
    nota_final numeric(5,2),
    feedback_json jsonb NOT NULL,
    is_degustacao_free boolean DEFAULT false NOT NULL,
    chave_idempotencia character varying(120),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: editais; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.editais (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    banca_id uuid,
    numero character varying(64) NOT NULL,
    titulo character varying(220) NOT NULL,
    data_prova date,
    proxima_prova boolean DEFAULT false NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: edital_assuntos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.edital_assuntos (
    edital_id uuid NOT NULL,
    assunto_id uuid NOT NULL
);


--
-- Name: eventos_produto; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.eventos_produto (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid,
    concurso_id uuid,
    nome_evento character varying(80) NOT NULL,
    ponto_bloqueio character varying(80),
    metadata_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: feriados; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.feriados (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    data_feriado date NOT NULL,
    nome character varying(160) NOT NULL,
    nacional boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: flashcards_cartoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.flashcards_cartoes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    assunto_id uuid NOT NULL,
    codigo character varying(80) NOT NULL,
    ordem smallint NOT NULL,
    nivel_alvo public.trilha_estudo DEFAULT 'iniciante'::public.trilha_estudo NOT NULL,
    tipo_card character varying(64) NOT NULL,
    frente_pergunta text NOT NULL,
    verso_resposta_direta text NOT NULL,
    ancora_referencia text,
    ativo boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT flashcards_cartoes_ordem_check CHECK (((ordem >= 1) AND (ordem <= 50)))
);


--
-- Name: flashcards_progresso; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.flashcards_progresso (
    usuario_id uuid NOT NULL,
    cartao_id uuid NOT NULL,
    stability double precision DEFAULT 0.0 NOT NULL,
    difficulty double precision DEFAULT 0.0 NOT NULL,
    reps integer DEFAULT 0 NOT NULL,
    lapses integer DEFAULT 0 NOT NULL,
    state smallint DEFAULT 0 NOT NULL,
    last_review_at timestamp with time zone,
    due_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: ia_idiomas_estado; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ia_idiomas_estado (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    frente character varying(16) NOT NULL,
    diagnostico_concluido boolean DEFAULT false NOT NULL,
    tijolo_atual character varying(24) DEFAULT 'DIAGNOSTICO'::character varying NOT NULL,
    rodadas_limpas smallint DEFAULT 0 NOT NULL,
    lista_viva_json jsonb DEFAULT '[]'::jsonb NOT NULL,
    ultimo_exercicio_json jsonb,
    interacoes_free_usadas smallint DEFAULT 0 NOT NULL,
    interacoes_mes_usadas smallint DEFAULT 0 NOT NULL,
    mes_ref character(7) DEFAULT to_char(now(), 'YYYY-MM'::text) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ia_idiomas_estado_frente_check CHECK (((frente)::text = ANY ((ARRAY['ING'::character varying, 'ESP'::character varying, 'FR'::character varying, 'LIT'::character varying])::text[]))),
    CONSTRAINT ia_idiomas_estado_interacoes_free_usadas_check CHECK ((interacoes_free_usadas >= 0)),
    CONSTRAINT ia_idiomas_estado_interacoes_mes_usadas_check CHECK ((interacoes_mes_usadas >= 0))
);


--
-- Name: ia_interacoes_log; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ia_interacoes_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    modulo character varying(32) NOT NULL,
    frente_ou_disc character varying(32),
    modelo character varying(64) NOT NULL,
    tokens_input integer DEFAULT 0 NOT NULL,
    tokens_cache_read integer DEFAULT 0 NOT NULL,
    tokens_output integer DEFAULT 0 NOT NULL,
    custo_estimado_usd numeric(10,6) DEFAULT 0 NOT NULL,
    latencia_ms integer,
    sucesso boolean DEFAULT true NOT NULL,
    erro_codigo character varying(64),
    is_free boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: importacoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.importacoes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    admin_id uuid,
    tipo_ativo character varying(64) NOT NULL,
    arquivo_nome character varying(260) NOT NULL,
    total_linhas integer DEFAULT 0 NOT NULL,
    linhas_inseridas integer DEFAULT 0 NOT NULL,
    linhas_atualizadas integer DEFAULT 0 NOT NULL,
    linhas_erro integer DEFAULT 0 NOT NULL,
    log_erros_json jsonb DEFAULT '[]'::jsonb NOT NULL,
    status character varying(32) DEFAULT 'pendente'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    finalizado_em timestamp with time zone
);


--
-- Name: midias; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.midias (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    conteudo_id uuid NOT NULL,
    tipo character varying(32) DEFAULT 'video_hls'::character varying NOT NULL,
    storage_key text NOT NULL,
    duracao_seg integer,
    status_transcode character varying(32) DEFAULT 'pendente'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: nps_configuracoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nps_configuracoes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    ativo boolean DEFAULT false NOT NULL,
    pergunta text NOT NULL,
    dias_minimos_conta smallint DEFAULT 14 NOT NULL,
    intervalo_repeticao_dias smallint DEFAULT 90 NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: nps_respostas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.nps_respostas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    nota smallint,
    comentario text,
    validado_admin boolean DEFAULT false NOT NULL,
    dispensado boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT nps_respostas_nota_check CHECK (((nota >= 0) AND (nota <= 10)))
);


--
-- Name: pagamentos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pagamentos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    assinatura_id uuid,
    voucher_id uuid,
    asaas_payment_id character varying(120),
    meio_pagamento public.meio_pagamento NOT NULL,
    parcelas smallint DEFAULT 1 NOT NULL,
    valor_bruto_centavos integer NOT NULL,
    desconto_centavos integer DEFAULT 0 NOT NULL,
    valor_liquido_centavos integer NOT NULL,
    is_upgrade_proporcional boolean DEFAULT false NOT NULL,
    status public.status_pagamento DEFAULT 'pendente'::public.status_pagamento NOT NULL,
    confirmado_em timestamp with time zone,
    estornado_em timestamp with time zone,
    webhook_evento_id uuid,
    chave_idempotencia character varying(120),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT pagamentos_parcelas_check CHECK (((parcelas >= 1) AND (parcelas <= 12)))
);


--
-- Name: parcelamento_acrescimos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.parcelamento_acrescimos (
    parcelas smallint NOT NULL,
    acrescimo_pct numeric(6,4) NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT parcelamento_acrescimos_acrescimo_pct_check CHECK ((acrescimo_pct >= (0)::numeric)),
    CONSTRAINT parcelamento_acrescimos_parcelas_check CHECK (((parcelas >= 2) AND (parcelas <= 12)))
);


--
-- Name: pedidos_lgpd; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.pedidos_lgpd (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid,
    email_solicitante character varying(254) NOT NULL,
    tipo public.tipo_pedido_lgpd NOT NULL,
    status public.status_pedido_lgpd DEFAULT 'aberto'::public.status_pedido_lgpd NOT NULL,
    prazo_limite timestamp with time zone DEFAULT (now() + '15 days'::interval) NOT NULL,
    observacao_admin text,
    atendido_por uuid,
    atendido_em timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: perfis_estudo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.perfis_estudo (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    modo_tela_inicial public.modo_tela_inicial DEFAULT 'descoberta'::public.modo_tela_inicial NOT NULL,
    trilha_preferida public.trilha_estudo DEFAULT 'iniciante'::public.trilha_estudo NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: planos_precos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.planos_precos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    produto_codigo character varying(48) NOT NULL,
    tipo_produto public.tipo_produto_comercial NOT NULL,
    nome_exibicao character varying(160) NOT NULL,
    descricao text,
    preco_vista_centavos integer NOT NULL,
    preco_12x_fixo_centavos integer,
    preco_cartao_fixo_centavos integer,
    parcelas_max smallint DEFAULT 12 NOT NULL,
    duracao_dias smallint DEFAULT 365 NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT planos_precos_parcelas_max_check CHECK (((parcelas_max >= 1) AND (parcelas_max <= 12))),
    CONSTRAINT planos_precos_preco_vista_centavos_check CHECK ((preco_vista_centavos > 0))
);


--
-- Name: questao_assuntos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.questao_assuntos (
    questao_id uuid NOT NULL,
    assunto_id uuid NOT NULL,
    principal boolean DEFAULT true NOT NULL
);


--
-- Name: questoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.questoes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    banca_id uuid,
    edital_id uuid,
    codigo character varying(80) NOT NULL,
    grupo_tronco character varying(80),
    categoria_origem public.categoria_origem_questao NOT NULL,
    ano smallint,
    fase character varying(80),
    caderno character varying(160),
    questao_fonte character varying(40),
    numero_item character varying(24),
    tipo public.tipo_questao NOT NULL,
    texto_base text,
    referencia_texto_base text,
    comando text,
    enunciado text NOT NULL,
    alternativas_me jsonb,
    imagens_media text,
    gabarito character(1) NOT NULL,
    comentario_legado text,
    comentario_cirurgico text,
    ancoragem_obra_ou_norma text,
    dificuldade smallint,
    classificacao public.classificacao_questao DEFAULT 'nuclear_direta'::public.classificacao_questao NOT NULL,
    nivel public.trilha_estudo,
    exclusiva_simulado boolean DEFAULT false NOT NULL,
    status_triagem character varying(64),
    status_vigencia character varying(64) DEFAULT 'VIGENTE_2026'::character varying,
    data_avaliacao_vigencia date,
    anulada boolean DEFAULT false NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    versao integer DEFAULT 1 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_questoes_me_alternativas CHECK (((tipo = 'certo_errado'::public.tipo_questao) OR ((alternativas_me IS NOT NULL) AND (jsonb_typeof(alternativas_me) = 'array'::text)))),
    CONSTRAINT questoes_dificuldade_check CHECK (((dificuldade >= 1) AND (dificuldade <= 5))),
    CONSTRAINT questoes_gabarito_check CHECK ((gabarito = ANY (ARRAY['C'::bpchar, 'E'::bpchar, 'A'::bpchar, 'B'::bpchar, 'D'::bpchar, 'X'::bpchar])))
);


--
-- Name: realizacoes_simulado; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.realizacoes_simulado (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    simulado_id uuid NOT NULL,
    turno1_iniciado_em timestamp with time zone,
    turno1_expira_em timestamp with time zone,
    turno1_finalizado_em timestamp with time zone,
    turno2_iniciado_em timestamp with time zone,
    turno2_expira_em timestamp with time zone,
    turno2_finalizado_em timestamp with time zone,
    finalizada_em timestamp with time zone,
    acertos smallint DEFAULT 0 NOT NULL,
    erros smallint DEFAULT 0 NOT NULL,
    brancos smallint DEFAULT 0 NOT NULL,
    nota_liquida numeric(6,2) DEFAULT 0.00 NOT NULL,
    erros_importados_caderno boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: reportes_erro; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reportes_erro (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    questao_id uuid NOT NULL,
    categoria character varying(64) NOT NULL,
    descricao text NOT NULL,
    status public.status_reporte_erro DEFAULT 'aberto'::public.status_reporte_erro NOT NULL,
    resposta_admin text,
    resolvido_por uuid,
    resolvido_em timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: respostas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.respostas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    questao_id uuid NOT NULL,
    tarefa_id uuid,
    sessao_treino_livre_id uuid,
    resposta_marcada character(1) NOT NULL,
    acertou boolean NOT NULL,
    tempo_ms integer,
    chave_idempotencia character varying(120),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT respostas_resposta_marcada_check CHECK ((resposta_marcada = ANY (ARRAY['C'::bpchar, 'E'::bpchar, 'A'::bpchar, 'B'::bpchar, 'D'::bpchar])))
);


--
-- Name: respostas_simulado; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.respostas_simulado (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    realizacao_id uuid NOT NULL,
    questao_id uuid NOT NULL,
    resposta_marcada character(1),
    acertou boolean,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT respostas_simulado_resposta_marcada_check CHECK (((resposta_marcada = ANY (ARRAY['C'::bpchar, 'E'::bpchar, 'A'::bpchar, 'B'::bpchar, 'D'::bpchar])) OR (resposta_marcada IS NULL)))
);


--
-- Name: sessoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessoes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    token character varying(255) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    ip_address character varying(64),
    user_agent text,
    revogada_por_limite boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: sessoes_treino_livre; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessoes_treino_livre (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    concurso_id uuid NOT NULL,
    caminho smallint NOT NULL,
    filtros_json jsonb DEFAULT '{}'::jsonb NOT NULL,
    qtd_solicitada smallint NOT NULL,
    questoes_ids uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    finalizada_em timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT sessoes_treino_livre_caminho_check CHECK ((caminho = ANY (ARRAY[1, 2, 3]))),
    CONSTRAINT sessoes_treino_livre_qtd_solicitada_check CHECK ((qtd_solicitada = ANY (ARRAY[10, 20, 30, 50])))
);


--
-- Name: simulado_estatisticas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.simulado_estatisticas (
    simulado_id uuid NOT NULL,
    total_concluintes integer DEFAULT 0 NOT NULL,
    media_nota numeric(6,2),
    mediana_nota numeric(6,2),
    maior_nota numeric(6,2),
    histograma_json jsonb DEFAULT '[]'::jsonb NOT NULL,
    desempenho_frentes jsonb DEFAULT '{}'::jsonb NOT NULL,
    psicometria_itens jsonb DEFAULT '{}'::jsonb NOT NULL,
    calculado_em timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: simulado_itens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.simulado_itens (
    simulado_id uuid NOT NULL,
    questao_id uuid NOT NULL,
    turno smallint NOT NULL,
    ordem smallint NOT NULL,
    CONSTRAINT simulado_itens_turno_check CHECK ((turno = ANY (ARRAY[1, 2])))
);


--
-- Name: simulados; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.simulados (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    codigo character varying(64) NOT NULL,
    titulo character varying(220) NOT NULL,
    edicao_numero smallint NOT NULL,
    nivel public.trilha_estudo NOT NULL,
    simulado_free boolean DEFAULT false NOT NULL,
    duracao_turno1_min smallint DEFAULT 210 NOT NULL,
    duracao_turno2_min smallint DEFAULT 210 NOT NULL,
    peso_acerto numeric(4,2) DEFAULT 1.00 NOT NULL,
    peso_erro numeric(4,2) DEFAULT '-0.25'::numeric NOT NULL,
    nota_corte numeric(6,2) DEFAULT 120.00 NOT NULL,
    min_participantes smallint DEFAULT 30 NOT NULL,
    criterios jsonb DEFAULT '{}'::jsonb NOT NULL,
    status public.status_publicacao DEFAULT 'rascunho'::public.status_publicacao NOT NULL,
    publicado_em timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: simulados_avulsos_comprados; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.simulados_avulsos_comprados (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    simulado_id uuid NOT NULL,
    pagamento_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: tarefa_questoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tarefa_questoes (
    tarefa_id uuid NOT NULL,
    questao_id uuid NOT NULL,
    ordem smallint NOT NULL
);


--
-- Name: tarefas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tarefas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    cronograma_id uuid NOT NULL,
    usuario_id uuid NOT NULL,
    assunto_id uuid NOT NULL,
    data_agendada date NOT NULL,
    ordem_dia smallint DEFAULT 1 NOT NULL,
    minutos_estimados integer NOT NULL,
    parte_numero smallint DEFAULT 1 NOT NULL,
    total_partes smallint DEFAULT 1 NOT NULL,
    status public.status_tarefa DEFAULT 'pendente'::public.status_tarefa NOT NULL,
    concluida_em timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(254) NOT NULL,
    email_verificado boolean DEFAULT false NOT NULL,
    nome character varying(180) NOT NULL,
    imagem_url text,
    papel public.papel_usuario DEFAULT 'aluno'::public.papel_usuario NOT NULL,
    senha_hash_argon2 text,
    tentativas_falhas smallint DEFAULT 0 NOT NULL,
    bloqueado_ate timestamp with time zone,
    termos_versao_aceita character varying(32),
    termos_aceito_em timestamp with time zone,
    boas_vindas_vista_em timestamp with time zone,
    ativo boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: verificacoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.verificacoes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    identificador character varying(254) NOT NULL,
    valor text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: voucher_usos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.voucher_usos (
    voucher_id uuid NOT NULL,
    usuario_id uuid NOT NULL,
    pagamento_id uuid,
    usado_em timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: vouchers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vouchers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    concurso_id uuid NOT NULL,
    codigo character varying(48) NOT NULL,
    tipo public.tipo_voucher NOT NULL,
    valor integer NOT NULL,
    produtos_permitidos character varying(48)[],
    usuario_destinatario_email character varying(254),
    limite_usos_global integer,
    usos_atuais integer DEFAULT 0 NOT NULL,
    valido_de timestamp with time zone DEFAULT now() NOT NULL,
    valido_ate timestamp with time zone NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT vouchers_valor_check CHECK ((valor > 0))
);


--
-- Name: vw_atlas; Type: MATERIALIZED VIEW; Schema: public; Owner: -
--

CREATE MATERIALIZED VIEW public.vw_atlas AS
 WITH folhas AS (
         SELECT a.id,
            a.concurso_id,
            a.pai_id,
            a.codigo,
            a.nome,
            a.nivel_arvore,
            a.escopo_fase,
            a.incidencia_2003_2018,
            a.incidencia_2024_2026,
            a.incidencia_discursivas,
            a.incidencia_propria,
            a.incidencia_indice_peso_total,
            sum(a.incidencia_propria) OVER (PARTITION BY a.concurso_id) AS total_concurso,
            sum(a.incidencia_propria) OVER (PARTITION BY a.concurso_id ORDER BY a.incidencia_propria DESC, a.ordem_edital, a.codigo ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS acumulado_concurso
           FROM public.assuntos a
          WHERE ((a.nivel_arvore = 3) AND (a.ativo = true) AND (a.escopo_fase <> '2a_fase_exclusiva'::public.escopo_fase_assunto))
        )
 SELECT id AS assunto_id,
    concurso_id,
    pai_id,
    codigo,
    nome,
    escopo_fase,
    incidencia_2003_2018,
    incidencia_2024_2026,
    incidencia_discursivas,
    incidencia_propria,
    incidencia_indice_peso_total,
        CASE
            WHEN (total_concurso > (0)::numeric) THEN round(((acumulado_concurso / total_concurso) * 100.0), 2)
            ELSE 100.00
        END AS pct_acumulado,
    (
        CASE
            WHEN ((total_concurso <= (0)::numeric) OR (incidencia_propria <= (0)::numeric)) THEN 'D'::text
            WHEN ((acumulado_concurso / total_concurso) <= 0.40) THEN 'A'::text
            WHEN ((acumulado_concurso / total_concurso) <= 0.60) THEN 'B'::text
            WHEN ((acumulado_concurso / total_concurso) <= 0.75) THEN 'C'::text
            ELSE 'D'::text
        END)::character(1) AS faixa_incidencia
   FROM folhas f
  WITH NO DATA;


--
-- Name: webhook_eventos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.webhook_eventos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    provedor character varying(32) DEFAULT 'asaas'::character varying NOT NULL,
    evento_id character varying(120) NOT NULL,
    tipo_evento character varying(80) NOT NULL,
    payload_json jsonb NOT NULL,
    processado_em timestamp with time zone,
    erro_processo text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: agenda_ausencias agenda_ausencias_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agenda_ausencias
    ADD CONSTRAINT agenda_ausencias_pkey PRIMARY KEY (id);


--
-- Name: ajuda_artigos ajuda_artigos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ajuda_artigos
    ADD CONSTRAINT ajuda_artigos_pkey PRIMARY KEY (id);


--
-- Name: ajuda_artigos ajuda_artigos_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ajuda_artigos
    ADD CONSTRAINT ajuda_artigos_slug_key UNIQUE (slug);


--
-- Name: ajuda_categorias ajuda_categorias_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ajuda_categorias
    ADD CONSTRAINT ajuda_categorias_pkey PRIMARY KEY (id);


--
-- Name: ajuda_categorias ajuda_categorias_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ajuda_categorias
    ADD CONSTRAINT ajuda_categorias_slug_key UNIQUE (slug);


--
-- Name: ajuda_votos ajuda_votos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ajuda_votos
    ADD CONSTRAINT ajuda_votos_pkey PRIMARY KEY (id);


--
-- Name: alerta_leituras alerta_leituras_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerta_leituras
    ADD CONSTRAINT alerta_leituras_pkey PRIMARY KEY (alerta_id, usuario_id);


--
-- Name: alerta_vinculos alerta_vinculos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerta_vinculos
    ADD CONSTRAINT alerta_vinculos_pkey PRIMARY KEY (id);


--
-- Name: alertas alertas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alertas
    ADD CONSTRAINT alertas_pkey PRIMARY KEY (id);


--
-- Name: assinaturas assinaturas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assinaturas
    ADD CONSTRAINT assinaturas_pkey PRIMARY KEY (id);


--
-- Name: assuntos assuntos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assuntos
    ADD CONSTRAINT assuntos_pkey PRIMARY KEY (id);


--
-- Name: atualidades_assuntos atualidades_assuntos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atualidades_assuntos
    ADD CONSTRAINT atualidades_assuntos_pkey PRIMARY KEY (dossie_id, assunto_id);


--
-- Name: atualidades_dossies atualidades_dossies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atualidades_dossies
    ADD CONSTRAINT atualidades_dossies_pkey PRIMARY KEY (id);


--
-- Name: auditoria auditoria_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria
    ADD CONSTRAINT auditoria_pkey PRIMARY KEY (id);


--
-- Name: bancas bancas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bancas
    ADD CONSTRAINT bancas_pkey PRIMARY KEY (id);


--
-- Name: bancas bancas_sigla_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bancas
    ADD CONSTRAINT bancas_sigla_key UNIQUE (sigla);


--
-- Name: base_conhecimento_eventos base_conhecimento_eventos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.base_conhecimento_eventos
    ADD CONSTRAINT base_conhecimento_eventos_pkey PRIMARY KEY (id);


--
-- Name: base_conhecimento base_conhecimento_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.base_conhecimento
    ADD CONSTRAINT base_conhecimento_pkey PRIMARY KEY (usuario_id, assunto_id);


--
-- Name: caderno_erros caderno_erros_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caderno_erros
    ADD CONSTRAINT caderno_erros_pkey PRIMARY KEY (id);


--
-- Name: caderno_notas caderno_notas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caderno_notas
    ADD CONSTRAINT caderno_notas_pkey PRIMARY KEY (id);


--
-- Name: conclusoes_aula conclusoes_aula_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conclusoes_aula
    ADD CONSTRAINT conclusoes_aula_pkey PRIMARY KEY (usuario_id, conteudo_id);


--
-- Name: concursos concursos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.concursos
    ADD CONSTRAINT concursos_pkey PRIMARY KEY (id);


--
-- Name: concursos concursos_sigla_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.concursos
    ADD CONSTRAINT concursos_sigla_key UNIQUE (sigla);


--
-- Name: configuracoes configuracoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.configuracoes
    ADD CONSTRAINT configuracoes_pkey PRIMARY KEY (chave);


--
-- Name: consumo_free consumo_free_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumo_free
    ADD CONSTRAINT consumo_free_pkey PRIMARY KEY (id);


--
-- Name: contas contas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contas
    ADD CONSTRAINT contas_pkey PRIMARY KEY (id);


--
-- Name: conteudo_assuntos conteudo_assuntos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conteudo_assuntos
    ADD CONSTRAINT conteudo_assuntos_pkey PRIMARY KEY (conteudo_id, assunto_id);


--
-- Name: conteudos conteudos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conteudos
    ADD CONSTRAINT conteudos_pkey PRIMARY KEY (id);


--
-- Name: cronogramas cronogramas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cronogramas
    ADD CONSTRAINT cronogramas_pkey PRIMARY KEY (id);


--
-- Name: dados_fiscais_usuario dados_fiscais_usuario_asaas_customer_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dados_fiscais_usuario
    ADD CONSTRAINT dados_fiscais_usuario_asaas_customer_id_key UNIQUE (asaas_customer_id);


--
-- Name: dados_fiscais_usuario dados_fiscais_usuario_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dados_fiscais_usuario
    ADD CONSTRAINT dados_fiscais_usuario_pkey PRIMARY KEY (usuario_id);


--
-- Name: discursivas_questoes discursivas_questoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discursivas_questoes
    ADD CONSTRAINT discursivas_questoes_pkey PRIMARY KEY (id);


--
-- Name: discursivas_submissoes discursivas_submissoes_chave_idempotencia_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discursivas_submissoes
    ADD CONSTRAINT discursivas_submissoes_chave_idempotencia_key UNIQUE (chave_idempotencia);


--
-- Name: discursivas_submissoes discursivas_submissoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discursivas_submissoes
    ADD CONSTRAINT discursivas_submissoes_pkey PRIMARY KEY (id);


--
-- Name: editais editais_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.editais
    ADD CONSTRAINT editais_pkey PRIMARY KEY (id);


--
-- Name: edital_assuntos edital_assuntos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.edital_assuntos
    ADD CONSTRAINT edital_assuntos_pkey PRIMARY KEY (edital_id, assunto_id);


--
-- Name: eventos_produto eventos_produto_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.eventos_produto
    ADD CONSTRAINT eventos_produto_pkey PRIMARY KEY (id);


--
-- Name: feriados feriados_data_feriado_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feriados
    ADD CONSTRAINT feriados_data_feriado_key UNIQUE (data_feriado);


--
-- Name: feriados feriados_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.feriados
    ADD CONSTRAINT feriados_pkey PRIMARY KEY (id);


--
-- Name: flashcards_cartoes flashcards_cartoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.flashcards_cartoes
    ADD CONSTRAINT flashcards_cartoes_pkey PRIMARY KEY (id);


--
-- Name: flashcards_progresso flashcards_progresso_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.flashcards_progresso
    ADD CONSTRAINT flashcards_progresso_pkey PRIMARY KEY (usuario_id, cartao_id);


--
-- Name: ia_idiomas_estado ia_idiomas_estado_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ia_idiomas_estado
    ADD CONSTRAINT ia_idiomas_estado_pkey PRIMARY KEY (id);


--
-- Name: ia_interacoes_log ia_interacoes_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ia_interacoes_log
    ADD CONSTRAINT ia_interacoes_log_pkey PRIMARY KEY (id);


--
-- Name: importacoes importacoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.importacoes
    ADD CONSTRAINT importacoes_pkey PRIMARY KEY (id);


--
-- Name: midias midias_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.midias
    ADD CONSTRAINT midias_pkey PRIMARY KEY (id);


--
-- Name: nps_configuracoes nps_configuracoes_concurso_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nps_configuracoes
    ADD CONSTRAINT nps_configuracoes_concurso_id_key UNIQUE (concurso_id);


--
-- Name: nps_configuracoes nps_configuracoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nps_configuracoes
    ADD CONSTRAINT nps_configuracoes_pkey PRIMARY KEY (id);


--
-- Name: nps_respostas nps_respostas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nps_respostas
    ADD CONSTRAINT nps_respostas_pkey PRIMARY KEY (id);


--
-- Name: pagamentos pagamentos_asaas_payment_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamentos
    ADD CONSTRAINT pagamentos_asaas_payment_id_key UNIQUE (asaas_payment_id);


--
-- Name: pagamentos pagamentos_chave_idempotencia_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamentos
    ADD CONSTRAINT pagamentos_chave_idempotencia_key UNIQUE (chave_idempotencia);


--
-- Name: pagamentos pagamentos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamentos
    ADD CONSTRAINT pagamentos_pkey PRIMARY KEY (id);


--
-- Name: parcelamento_acrescimos parcelamento_acrescimos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parcelamento_acrescimos
    ADD CONSTRAINT parcelamento_acrescimos_pkey PRIMARY KEY (parcelas);


--
-- Name: pedidos_lgpd pedidos_lgpd_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedidos_lgpd
    ADD CONSTRAINT pedidos_lgpd_pkey PRIMARY KEY (id);


--
-- Name: perfis_estudo perfis_estudo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.perfis_estudo
    ADD CONSTRAINT perfis_estudo_pkey PRIMARY KEY (id);


--
-- Name: planos_precos planos_precos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.planos_precos
    ADD CONSTRAINT planos_precos_pkey PRIMARY KEY (id);


--
-- Name: questao_assuntos questao_assuntos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questao_assuntos
    ADD CONSTRAINT questao_assuntos_pkey PRIMARY KEY (questao_id, assunto_id);


--
-- Name: questoes questoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questoes
    ADD CONSTRAINT questoes_pkey PRIMARY KEY (id);


--
-- Name: realizacoes_simulado realizacoes_simulado_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.realizacoes_simulado
    ADD CONSTRAINT realizacoes_simulado_pkey PRIMARY KEY (id);


--
-- Name: reportes_erro reportes_erro_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reportes_erro
    ADD CONSTRAINT reportes_erro_pkey PRIMARY KEY (id);


--
-- Name: respostas respostas_chave_idempotencia_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.respostas
    ADD CONSTRAINT respostas_chave_idempotencia_key UNIQUE (chave_idempotencia);


--
-- Name: respostas respostas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.respostas
    ADD CONSTRAINT respostas_pkey PRIMARY KEY (id);


--
-- Name: respostas_simulado respostas_simulado_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.respostas_simulado
    ADD CONSTRAINT respostas_simulado_pkey PRIMARY KEY (id);


--
-- Name: sessoes sessoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessoes
    ADD CONSTRAINT sessoes_pkey PRIMARY KEY (id);


--
-- Name: sessoes sessoes_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessoes
    ADD CONSTRAINT sessoes_token_key UNIQUE (token);


--
-- Name: sessoes_treino_livre sessoes_treino_livre_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessoes_treino_livre
    ADD CONSTRAINT sessoes_treino_livre_pkey PRIMARY KEY (id);


--
-- Name: simulado_estatisticas simulado_estatisticas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulado_estatisticas
    ADD CONSTRAINT simulado_estatisticas_pkey PRIMARY KEY (simulado_id);


--
-- Name: simulado_itens simulado_itens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulado_itens
    ADD CONSTRAINT simulado_itens_pkey PRIMARY KEY (simulado_id, questao_id);


--
-- Name: simulados_avulsos_comprados simulados_avulsos_comprados_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulados_avulsos_comprados
    ADD CONSTRAINT simulados_avulsos_comprados_pkey PRIMARY KEY (id);


--
-- Name: simulados simulados_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulados
    ADD CONSTRAINT simulados_pkey PRIMARY KEY (id);


--
-- Name: tarefa_questoes tarefa_questoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tarefa_questoes
    ADD CONSTRAINT tarefa_questoes_pkey PRIMARY KEY (tarefa_id, questao_id);


--
-- Name: tarefas tarefas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tarefas
    ADD CONSTRAINT tarefas_pkey PRIMARY KEY (id);


--
-- Name: assuntos uq_assuntos_concurso_codigo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assuntos
    ADD CONSTRAINT uq_assuntos_concurso_codigo UNIQUE (concurso_id, codigo);


--
-- Name: atualidades_dossies uq_atualidades_concurso_codigo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atualidades_dossies
    ADD CONSTRAINT uq_atualidades_concurso_codigo UNIQUE (concurso_id, codigo);


--
-- Name: caderno_erros uq_caderno_erros_usuario_questao; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caderno_erros
    ADD CONSTRAINT uq_caderno_erros_usuario_questao UNIQUE (usuario_id, questao_id);


--
-- Name: consumo_free uq_consumo_free_item; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumo_free
    ADD CONSTRAINT uq_consumo_free_item UNIQUE (usuario_id, concurso_id, recurso, recurso_id);


--
-- Name: contas uq_contas_provider_account; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contas
    ADD CONSTRAINT uq_contas_provider_account UNIQUE (provider_id, account_id);


--
-- Name: conteudos uq_conteudos_concurso_codigo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conteudos
    ADD CONSTRAINT uq_conteudos_concurso_codigo UNIQUE (concurso_id, codigo);


--
-- Name: discursivas_questoes uq_discursivas_concurso_codigo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discursivas_questoes
    ADD CONSTRAINT uq_discursivas_concurso_codigo UNIQUE (concurso_id, codigo);


--
-- Name: editais uq_editais_concurso_numero; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.editais
    ADD CONSTRAINT uq_editais_concurso_numero UNIQUE (concurso_id, numero);


--
-- Name: flashcards_cartoes uq_flashcards_concurso_codigo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.flashcards_cartoes
    ADD CONSTRAINT uq_flashcards_concurso_codigo UNIQUE (concurso_id, codigo);


--
-- Name: ia_idiomas_estado uq_ia_idiomas_usuario_concurso_frente; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ia_idiomas_estado
    ADD CONSTRAINT uq_ia_idiomas_usuario_concurso_frente UNIQUE (usuario_id, concurso_id, frente);


--
-- Name: perfis_estudo uq_perfis_usuario_concurso; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.perfis_estudo
    ADD CONSTRAINT uq_perfis_usuario_concurso UNIQUE (usuario_id, concurso_id);


--
-- Name: planos_precos uq_planos_concurso_codigo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.planos_precos
    ADD CONSTRAINT uq_planos_concurso_codigo UNIQUE (concurso_id, produto_codigo);


--
-- Name: questoes uq_questoes_concurso_codigo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questoes
    ADD CONSTRAINT uq_questoes_concurso_codigo UNIQUE (concurso_id, codigo);


--
-- Name: realizacoes_simulado uq_realizacoes_usuario_simulado; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.realizacoes_simulado
    ADD CONSTRAINT uq_realizacoes_usuario_simulado UNIQUE (usuario_id, simulado_id);


--
-- Name: respostas_simulado uq_respostas_simulado_item; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.respostas_simulado
    ADD CONSTRAINT uq_respostas_simulado_item UNIQUE (realizacao_id, questao_id);


--
-- Name: simulados_avulsos_comprados uq_sim_avulso_usuario_simulado; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulados_avulsos_comprados
    ADD CONSTRAINT uq_sim_avulso_usuario_simulado UNIQUE (usuario_id, simulado_id);


--
-- Name: simulado_itens uq_simulado_itens_ordem; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulado_itens
    ADD CONSTRAINT uq_simulado_itens_ordem UNIQUE (simulado_id, turno, ordem);


--
-- Name: simulados uq_simulados_concurso_codigo; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulados
    ADD CONSTRAINT uq_simulados_concurso_codigo UNIQUE (concurso_id, codigo);


--
-- Name: usuarios usuarios_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_email_key UNIQUE (email);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id);


--
-- Name: verificacoes verificacoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.verificacoes
    ADD CONSTRAINT verificacoes_pkey PRIMARY KEY (id);


--
-- Name: voucher_usos voucher_usos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.voucher_usos
    ADD CONSTRAINT voucher_usos_pkey PRIMARY KEY (voucher_id, usuario_id);


--
-- Name: vouchers vouchers_codigo_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vouchers
    ADD CONSTRAINT vouchers_codigo_key UNIQUE (codigo);


--
-- Name: vouchers vouchers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vouchers
    ADD CONSTRAINT vouchers_pkey PRIMARY KEY (id);


--
-- Name: webhook_eventos webhook_eventos_evento_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_eventos
    ADD CONSTRAINT webhook_eventos_evento_id_key UNIQUE (evento_id);


--
-- Name: webhook_eventos webhook_eventos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.webhook_eventos
    ADD CONSTRAINT webhook_eventos_pkey PRIMARY KEY (id);


--
-- Name: idx_ajuda_artigos_fts; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ajuda_artigos_fts ON public.ajuda_artigos USING gin (to_tsvector('portuguese'::regconfig, public.f_unaccent((((titulo)::text || ' '::text) || corpo_md))));


--
-- Name: idx_alerta_vinculos_assunto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_alerta_vinculos_assunto ON public.alerta_vinculos USING btree (assunto_id) WHERE (assunto_id IS NOT NULL);


--
-- Name: idx_alerta_vinculos_questao; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_alerta_vinculos_questao ON public.alerta_vinculos USING btree (questao_id) WHERE (questao_id IS NOT NULL);


--
-- Name: idx_assinaturas_usuario_ativas; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assinaturas_usuario_ativas ON public.assinaturas USING btree (usuario_id, concurso_id, status, fim_em DESC);


--
-- Name: idx_assuntos_concurso_nivel_ordem; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assuntos_concurso_nivel_ordem ON public.assuntos USING btree (concurso_id, nivel_arvore, ordem);


--
-- Name: idx_assuntos_nome_fts; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assuntos_nome_fts ON public.assuntos USING gin (to_tsvector('portuguese'::regconfig, public.f_unaccent((nome)::text)));


--
-- Name: idx_assuntos_pai; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_assuntos_pai ON public.assuntos USING btree (pai_id);


--
-- Name: idx_auditoria_entidade; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_auditoria_entidade ON public.auditoria USING btree (entidade, entidade_id, created_at DESC);


--
-- Name: idx_ausencias_usuario_concurso; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ausencias_usuario_concurso ON public.agenda_ausencias USING btree (usuario_id, concurso_id, data_inicio);


--
-- Name: idx_bc_eventos_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_bc_eventos_usuario ON public.base_conhecimento_eventos USING btree (usuario_id, created_at DESC);


--
-- Name: idx_caderno_erros_fila; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_caderno_erros_fila ON public.caderno_erros USING btree (usuario_id, concurso_id, status, ultimo_erro_em DESC);


--
-- Name: idx_caderno_notas_origem; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_caderno_notas_origem ON public.caderno_notas USING btree (usuario_id, origem_tipo, origem_id) WHERE (origem_id IS NOT NULL);


--
-- Name: idx_caderno_notas_usuario_assunto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_caderno_notas_usuario_assunto ON public.caderno_notas USING btree (usuario_id, concurso_id, assunto_id, created_at DESC);


--
-- Name: idx_consumo_free_contagem; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_consumo_free_contagem ON public.consumo_free USING btree (usuario_id, concurso_id, recurso);


--
-- Name: idx_contas_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_contas_usuario ON public.contas USING btree (usuario_id);


--
-- Name: idx_conteudo_assuntos_assunto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_conteudo_assuntos_assunto ON public.conteudo_assuntos USING btree (assunto_id);


--
-- Name: idx_dados_fiscais_cpf_hash; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_dados_fiscais_cpf_hash ON public.dados_fiscais_usuario USING btree (cpf_hash_busca);


--
-- Name: idx_disc_sub_degustacao; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_disc_sub_degustacao ON public.discursivas_submissoes USING btree (usuario_id, concurso_id) WHERE (is_degustacao_free = true);


--
-- Name: idx_disc_sub_usuario_concurso; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_disc_sub_usuario_concurso ON public.discursivas_submissoes USING btree (usuario_id, concurso_id, created_at DESC);


--
-- Name: idx_discursivas_concurso_disc_ano; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_discursivas_concurso_disc_ano ON public.discursivas_questoes USING btree (concurso_id, disciplina, ano DESC) WHERE (ativo = true);


--
-- Name: idx_eventos_produto_nome_data; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_eventos_produto_nome_data ON public.eventos_produto USING btree (nome_evento, created_at DESC);


--
-- Name: idx_flashcards_assunto_ordem; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_flashcards_assunto_ordem ON public.flashcards_cartoes USING btree (assunto_id, ordem) WHERE (ativo = true);


--
-- Name: idx_flashcards_progresso_due; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_flashcards_progresso_due ON public.flashcards_progresso USING btree (usuario_id, due_at);


--
-- Name: idx_ia_log_data_modulo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ia_log_data_modulo ON public.ia_interacoes_log USING btree (created_at DESC, modulo, is_free);


--
-- Name: idx_ia_log_usuario_mes; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ia_log_usuario_mes ON public.ia_interacoes_log USING btree (usuario_id, modulo, created_at DESC);


--
-- Name: idx_nps_usuario_data; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_nps_usuario_data ON public.nps_respostas USING btree (usuario_id, concurso_id, created_at DESC);


--
-- Name: idx_pagamentos_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pagamentos_status ON public.pagamentos USING btree (status, created_at DESC);


--
-- Name: idx_pagamentos_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_pagamentos_usuario ON public.pagamentos USING btree (usuario_id, created_at DESC);


--
-- Name: idx_questao_assuntos_assunto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_questao_assuntos_assunto ON public.questao_assuntos USING btree (assunto_id, questao_id);


--
-- Name: idx_questoes_enunciado_fts; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_questoes_enunciado_fts ON public.questoes USING gin (to_tsvector('portuguese'::regconfig, public.f_unaccent(enunciado)));


--
-- Name: idx_questoes_filtro_composto; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_questoes_filtro_composto ON public.questoes USING btree (concurso_id, ativo, anulada, exclusiva_simulado, categoria_origem, classificacao);


--
-- Name: idx_questoes_grupo_tronco; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_questoes_grupo_tronco ON public.questoes USING btree (concurso_id, grupo_tronco) WHERE (grupo_tronco IS NOT NULL);


--
-- Name: idx_realizacoes_simulado_finalizadas; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_realizacoes_simulado_finalizadas ON public.realizacoes_simulado USING btree (simulado_id, nota_liquida DESC) WHERE (finalizada_em IS NOT NULL);


--
-- Name: idx_reportes_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reportes_status ON public.reportes_erro USING btree (status, created_at DESC);


--
-- Name: idx_respostas_usuario_concurso_data; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_respostas_usuario_concurso_data ON public.respostas USING btree (usuario_id, concurso_id, created_at DESC);


--
-- Name: idx_respostas_usuario_questao_recent; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_respostas_usuario_questao_recent ON public.respostas USING btree (usuario_id, questao_id, created_at DESC);


--
-- Name: idx_sessoes_usuario_ativas; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_sessoes_usuario_ativas ON public.sessoes USING btree (usuario_id, expires_at DESC);


--
-- Name: idx_tarefas_cronograma_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tarefas_cronograma_status ON public.tarefas USING btree (cronograma_id, status);


--
-- Name: idx_tarefas_usuario_data; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_tarefas_usuario_data ON public.tarefas USING btree (usuario_id, data_agendada, status);


--
-- Name: idx_treino_livre_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_treino_livre_usuario ON public.sessoes_treino_livre USING btree (usuario_id, concurso_id, created_at DESC);


--
-- Name: idx_vw_atlas_concurso_faixa; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_vw_atlas_concurso_faixa ON public.vw_atlas USING btree (concurso_id, faixa_incidencia);


--
-- Name: uq_cronogramas_ativo_usuario_concurso; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_cronogramas_ativo_usuario_concurso ON public.cronogramas USING btree (usuario_id, concurso_id) WHERE (ativo = true);


--
-- Name: uq_editais_proxima_prova_por_concurso; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_editais_proxima_prova_por_concurso ON public.editais USING btree (concurso_id) WHERE (proxima_prova = true);


--
-- Name: uq_vw_atlas_assunto_id; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_vw_atlas_assunto_id ON public.vw_atlas USING btree (assunto_id);


--
-- Name: ajuda_artigos set_updated_at_ajuda_artigos; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_ajuda_artigos BEFORE UPDATE ON public.ajuda_artigos FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: alertas set_updated_at_alertas; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_alertas BEFORE UPDATE ON public.alertas FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: assinaturas set_updated_at_assinaturas; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_assinaturas BEFORE UPDATE ON public.assinaturas FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: assuntos set_updated_at_assuntos; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_assuntos BEFORE UPDATE ON public.assuntos FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: atualidades_dossies set_updated_at_atualidades_dossies; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_atualidades_dossies BEFORE UPDATE ON public.atualidades_dossies FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: base_conhecimento set_updated_at_base_conhecimento; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_base_conhecimento BEFORE UPDATE ON public.base_conhecimento FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: caderno_erros set_updated_at_caderno_erros; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_caderno_erros BEFORE UPDATE ON public.caderno_erros FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: caderno_notas set_updated_at_caderno_notas; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_caderno_notas BEFORE UPDATE ON public.caderno_notas FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: concursos set_updated_at_concursos; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_concursos BEFORE UPDATE ON public.concursos FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: configuracoes set_updated_at_configuracoes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_configuracoes BEFORE UPDATE ON public.configuracoes FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: contas set_updated_at_contas; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_contas BEFORE UPDATE ON public.contas FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: conteudos set_updated_at_conteudos; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_conteudos BEFORE UPDATE ON public.conteudos FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: cronogramas set_updated_at_cronogramas; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_cronogramas BEFORE UPDATE ON public.cronogramas FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: dados_fiscais_usuario set_updated_at_dados_fiscais_usuario; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_dados_fiscais_usuario BEFORE UPDATE ON public.dados_fiscais_usuario FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: discursivas_questoes set_updated_at_discursivas_questoes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_discursivas_questoes BEFORE UPDATE ON public.discursivas_questoes FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: editais set_updated_at_editais; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_editais BEFORE UPDATE ON public.editais FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: flashcards_cartoes set_updated_at_flashcards_cartoes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_flashcards_cartoes BEFORE UPDATE ON public.flashcards_cartoes FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: flashcards_progresso set_updated_at_flashcards_progresso; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_flashcards_progresso BEFORE UPDATE ON public.flashcards_progresso FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: ia_idiomas_estado set_updated_at_ia_idiomas_estado; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_ia_idiomas_estado BEFORE UPDATE ON public.ia_idiomas_estado FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: midias set_updated_at_midias; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_midias BEFORE UPDATE ON public.midias FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: nps_configuracoes set_updated_at_nps_configuracoes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_nps_configuracoes BEFORE UPDATE ON public.nps_configuracoes FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: pagamentos set_updated_at_pagamentos; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_pagamentos BEFORE UPDATE ON public.pagamentos FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: parcelamento_acrescimos set_updated_at_parcelamento_acrescimos; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_parcelamento_acrescimos BEFORE UPDATE ON public.parcelamento_acrescimos FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: perfis_estudo set_updated_at_perfis_estudo; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_perfis_estudo BEFORE UPDATE ON public.perfis_estudo FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: planos_precos set_updated_at_planos_precos; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_planos_precos BEFORE UPDATE ON public.planos_precos FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: questoes set_updated_at_questoes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_questoes BEFORE UPDATE ON public.questoes FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: realizacoes_simulado set_updated_at_realizacoes_simulado; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_realizacoes_simulado BEFORE UPDATE ON public.realizacoes_simulado FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: respostas_simulado set_updated_at_respostas_simulado; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_respostas_simulado BEFORE UPDATE ON public.respostas_simulado FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: sessoes set_updated_at_sessoes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_sessoes BEFORE UPDATE ON public.sessoes FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: simulados set_updated_at_simulados; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_simulados BEFORE UPDATE ON public.simulados FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: tarefas set_updated_at_tarefas; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_tarefas BEFORE UPDATE ON public.tarefas FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: usuarios set_updated_at_usuarios; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_usuarios BEFORE UPDATE ON public.usuarios FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: verificacoes set_updated_at_verificacoes; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_verificacoes BEFORE UPDATE ON public.verificacoes FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: vouchers set_updated_at_vouchers; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER set_updated_at_vouchers BEFORE UPDATE ON public.vouchers FOR EACH ROW EXECUTE FUNCTION public.trg_set_updated_at();


--
-- Name: agenda_ausencias agenda_ausencias_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agenda_ausencias
    ADD CONSTRAINT agenda_ausencias_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: agenda_ausencias agenda_ausencias_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agenda_ausencias
    ADD CONSTRAINT agenda_ausencias_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: ajuda_artigos ajuda_artigos_categoria_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ajuda_artigos
    ADD CONSTRAINT ajuda_artigos_categoria_id_fkey FOREIGN KEY (categoria_id) REFERENCES public.ajuda_categorias(id) ON DELETE RESTRICT;


--
-- Name: ajuda_votos ajuda_votos_artigo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ajuda_votos
    ADD CONSTRAINT ajuda_votos_artigo_id_fkey FOREIGN KEY (artigo_id) REFERENCES public.ajuda_artigos(id) ON DELETE CASCADE;


--
-- Name: ajuda_votos ajuda_votos_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ajuda_votos
    ADD CONSTRAINT ajuda_votos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: alerta_leituras alerta_leituras_alerta_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerta_leituras
    ADD CONSTRAINT alerta_leituras_alerta_id_fkey FOREIGN KEY (alerta_id) REFERENCES public.alertas(id) ON DELETE CASCADE;


--
-- Name: alerta_leituras alerta_leituras_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerta_leituras
    ADD CONSTRAINT alerta_leituras_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: alerta_vinculos alerta_vinculos_alerta_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerta_vinculos
    ADD CONSTRAINT alerta_vinculos_alerta_id_fkey FOREIGN KEY (alerta_id) REFERENCES public.alertas(id) ON DELETE CASCADE;


--
-- Name: alerta_vinculos alerta_vinculos_assunto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerta_vinculos
    ADD CONSTRAINT alerta_vinculos_assunto_id_fkey FOREIGN KEY (assunto_id) REFERENCES public.assuntos(id) ON DELETE CASCADE;


--
-- Name: alerta_vinculos alerta_vinculos_questao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alerta_vinculos
    ADD CONSTRAINT alerta_vinculos_questao_id_fkey FOREIGN KEY (questao_id) REFERENCES public.questoes(id) ON DELETE CASCADE;


--
-- Name: alertas alertas_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alertas
    ADD CONSTRAINT alertas_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: alertas alertas_criado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alertas
    ADD CONSTRAINT alertas_criado_por_fkey FOREIGN KEY (criado_por) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: assinaturas assinaturas_concedida_por_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assinaturas
    ADD CONSTRAINT assinaturas_concedida_por_admin_id_fkey FOREIGN KEY (concedida_por_admin_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: assinaturas assinaturas_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assinaturas
    ADD CONSTRAINT assinaturas_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: assinaturas assinaturas_plano_preco_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assinaturas
    ADD CONSTRAINT assinaturas_plano_preco_id_fkey FOREIGN KEY (plano_preco_id) REFERENCES public.planos_precos(id) ON DELETE RESTRICT;


--
-- Name: assinaturas assinaturas_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assinaturas
    ADD CONSTRAINT assinaturas_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: assuntos assuntos_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assuntos
    ADD CONSTRAINT assuntos_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: assuntos assuntos_pai_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assuntos
    ADD CONSTRAINT assuntos_pai_id_fkey FOREIGN KEY (pai_id) REFERENCES public.assuntos(id) ON DELETE RESTRICT;


--
-- Name: atualidades_assuntos atualidades_assuntos_assunto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atualidades_assuntos
    ADD CONSTRAINT atualidades_assuntos_assunto_id_fkey FOREIGN KEY (assunto_id) REFERENCES public.assuntos(id) ON DELETE CASCADE;


--
-- Name: atualidades_assuntos atualidades_assuntos_dossie_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atualidades_assuntos
    ADD CONSTRAINT atualidades_assuntos_dossie_id_fkey FOREIGN KEY (dossie_id) REFERENCES public.atualidades_dossies(id) ON DELETE CASCADE;


--
-- Name: atualidades_dossies atualidades_dossies_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.atualidades_dossies
    ADD CONSTRAINT atualidades_dossies_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: auditoria auditoria_ator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.auditoria
    ADD CONSTRAINT auditoria_ator_id_fkey FOREIGN KEY (ator_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: base_conhecimento base_conhecimento_assunto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.base_conhecimento
    ADD CONSTRAINT base_conhecimento_assunto_id_fkey FOREIGN KEY (assunto_id) REFERENCES public.assuntos(id) ON DELETE CASCADE;


--
-- Name: base_conhecimento_eventos base_conhecimento_eventos_assunto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.base_conhecimento_eventos
    ADD CONSTRAINT base_conhecimento_eventos_assunto_id_fkey FOREIGN KEY (assunto_id) REFERENCES public.assuntos(id) ON DELETE CASCADE;


--
-- Name: base_conhecimento_eventos base_conhecimento_eventos_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.base_conhecimento_eventos
    ADD CONSTRAINT base_conhecimento_eventos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: base_conhecimento base_conhecimento_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.base_conhecimento
    ADD CONSTRAINT base_conhecimento_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: caderno_erros caderno_erros_assunto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caderno_erros
    ADD CONSTRAINT caderno_erros_assunto_id_fkey FOREIGN KEY (assunto_id) REFERENCES public.assuntos(id) ON DELETE CASCADE;


--
-- Name: caderno_erros caderno_erros_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caderno_erros
    ADD CONSTRAINT caderno_erros_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: caderno_erros caderno_erros_questao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caderno_erros
    ADD CONSTRAINT caderno_erros_questao_id_fkey FOREIGN KEY (questao_id) REFERENCES public.questoes(id) ON DELETE CASCADE;


--
-- Name: caderno_erros caderno_erros_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caderno_erros
    ADD CONSTRAINT caderno_erros_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: caderno_notas caderno_notas_assunto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caderno_notas
    ADD CONSTRAINT caderno_notas_assunto_id_fkey FOREIGN KEY (assunto_id) REFERENCES public.assuntos(id) ON DELETE CASCADE;


--
-- Name: caderno_notas caderno_notas_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caderno_notas
    ADD CONSTRAINT caderno_notas_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: caderno_notas caderno_notas_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.caderno_notas
    ADD CONSTRAINT caderno_notas_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: conclusoes_aula conclusoes_aula_conteudo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conclusoes_aula
    ADD CONSTRAINT conclusoes_aula_conteudo_id_fkey FOREIGN KEY (conteudo_id) REFERENCES public.conteudos(id) ON DELETE CASCADE;


--
-- Name: conclusoes_aula conclusoes_aula_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conclusoes_aula
    ADD CONSTRAINT conclusoes_aula_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: configuracoes configuracoes_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.configuracoes
    ADD CONSTRAINT configuracoes_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE CASCADE;


--
-- Name: configuracoes configuracoes_updated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.configuracoes
    ADD CONSTRAINT configuracoes_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: consumo_free consumo_free_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumo_free
    ADD CONSTRAINT consumo_free_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: consumo_free consumo_free_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.consumo_free
    ADD CONSTRAINT consumo_free_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: contas contas_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.contas
    ADD CONSTRAINT contas_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: conteudo_assuntos conteudo_assuntos_assunto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conteudo_assuntos
    ADD CONSTRAINT conteudo_assuntos_assunto_id_fkey FOREIGN KEY (assunto_id) REFERENCES public.assuntos(id) ON DELETE CASCADE;


--
-- Name: conteudo_assuntos conteudo_assuntos_conteudo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conteudo_assuntos
    ADD CONSTRAINT conteudo_assuntos_conteudo_id_fkey FOREIGN KEY (conteudo_id) REFERENCES public.conteudos(id) ON DELETE CASCADE;


--
-- Name: conteudos conteudos_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.conteudos
    ADD CONSTRAINT conteudos_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: cronogramas cronogramas_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cronogramas
    ADD CONSTRAINT cronogramas_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: cronogramas cronogramas_edital_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cronogramas
    ADD CONSTRAINT cronogramas_edital_id_fkey FOREIGN KEY (edital_id) REFERENCES public.editais(id) ON DELETE SET NULL;


--
-- Name: cronogramas cronogramas_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cronogramas
    ADD CONSTRAINT cronogramas_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: dados_fiscais_usuario dados_fiscais_usuario_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dados_fiscais_usuario
    ADD CONSTRAINT dados_fiscais_usuario_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: discursivas_questoes discursivas_questoes_assunto_principal_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discursivas_questoes
    ADD CONSTRAINT discursivas_questoes_assunto_principal_id_fkey FOREIGN KEY (assunto_principal_id) REFERENCES public.assuntos(id) ON DELETE SET NULL;


--
-- Name: discursivas_questoes discursivas_questoes_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discursivas_questoes
    ADD CONSTRAINT discursivas_questoes_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: discursivas_submissoes discursivas_submissoes_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discursivas_submissoes
    ADD CONSTRAINT discursivas_submissoes_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: discursivas_submissoes discursivas_submissoes_discursiva_questao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discursivas_submissoes
    ADD CONSTRAINT discursivas_submissoes_discursiva_questao_id_fkey FOREIGN KEY (discursiva_questao_id) REFERENCES public.discursivas_questoes(id) ON DELETE RESTRICT;


--
-- Name: discursivas_submissoes discursivas_submissoes_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.discursivas_submissoes
    ADD CONSTRAINT discursivas_submissoes_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: editais editais_banca_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.editais
    ADD CONSTRAINT editais_banca_id_fkey FOREIGN KEY (banca_id) REFERENCES public.bancas(id) ON DELETE SET NULL;


--
-- Name: editais editais_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.editais
    ADD CONSTRAINT editais_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: edital_assuntos edital_assuntos_assunto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.edital_assuntos
    ADD CONSTRAINT edital_assuntos_assunto_id_fkey FOREIGN KEY (assunto_id) REFERENCES public.assuntos(id) ON DELETE CASCADE;


--
-- Name: edital_assuntos edital_assuntos_edital_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.edital_assuntos
    ADD CONSTRAINT edital_assuntos_edital_id_fkey FOREIGN KEY (edital_id) REFERENCES public.editais(id) ON DELETE CASCADE;


--
-- Name: eventos_produto eventos_produto_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.eventos_produto
    ADD CONSTRAINT eventos_produto_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE SET NULL;


--
-- Name: eventos_produto eventos_produto_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.eventos_produto
    ADD CONSTRAINT eventos_produto_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: flashcards_cartoes flashcards_cartoes_assunto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.flashcards_cartoes
    ADD CONSTRAINT flashcards_cartoes_assunto_id_fkey FOREIGN KEY (assunto_id) REFERENCES public.assuntos(id) ON DELETE RESTRICT;


--
-- Name: flashcards_cartoes flashcards_cartoes_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.flashcards_cartoes
    ADD CONSTRAINT flashcards_cartoes_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: flashcards_progresso flashcards_progresso_cartao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.flashcards_progresso
    ADD CONSTRAINT flashcards_progresso_cartao_id_fkey FOREIGN KEY (cartao_id) REFERENCES public.flashcards_cartoes(id) ON DELETE CASCADE;


--
-- Name: flashcards_progresso flashcards_progresso_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.flashcards_progresso
    ADD CONSTRAINT flashcards_progresso_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: ia_idiomas_estado ia_idiomas_estado_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ia_idiomas_estado
    ADD CONSTRAINT ia_idiomas_estado_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: ia_idiomas_estado ia_idiomas_estado_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ia_idiomas_estado
    ADD CONSTRAINT ia_idiomas_estado_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: ia_interacoes_log ia_interacoes_log_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ia_interacoes_log
    ADD CONSTRAINT ia_interacoes_log_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: ia_interacoes_log ia_interacoes_log_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ia_interacoes_log
    ADD CONSTRAINT ia_interacoes_log_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: importacoes importacoes_admin_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.importacoes
    ADD CONSTRAINT importacoes_admin_id_fkey FOREIGN KEY (admin_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: importacoes importacoes_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.importacoes
    ADD CONSTRAINT importacoes_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: midias midias_conteudo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.midias
    ADD CONSTRAINT midias_conteudo_id_fkey FOREIGN KEY (conteudo_id) REFERENCES public.conteudos(id) ON DELETE CASCADE;


--
-- Name: nps_configuracoes nps_configuracoes_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nps_configuracoes
    ADD CONSTRAINT nps_configuracoes_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE CASCADE;


--
-- Name: nps_respostas nps_respostas_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nps_respostas
    ADD CONSTRAINT nps_respostas_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: nps_respostas nps_respostas_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.nps_respostas
    ADD CONSTRAINT nps_respostas_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: pagamentos pagamentos_assinatura_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamentos
    ADD CONSTRAINT pagamentos_assinatura_id_fkey FOREIGN KEY (assinatura_id) REFERENCES public.assinaturas(id) ON DELETE SET NULL;


--
-- Name: pagamentos pagamentos_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamentos
    ADD CONSTRAINT pagamentos_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: pagamentos pagamentos_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamentos
    ADD CONSTRAINT pagamentos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: pagamentos pagamentos_voucher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamentos
    ADD CONSTRAINT pagamentos_voucher_id_fkey FOREIGN KEY (voucher_id) REFERENCES public.vouchers(id) ON DELETE SET NULL;


--
-- Name: pagamentos pagamentos_webhook_evento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pagamentos
    ADD CONSTRAINT pagamentos_webhook_evento_id_fkey FOREIGN KEY (webhook_evento_id) REFERENCES public.webhook_eventos(id) ON DELETE SET NULL;


--
-- Name: pedidos_lgpd pedidos_lgpd_atendido_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedidos_lgpd
    ADD CONSTRAINT pedidos_lgpd_atendido_por_fkey FOREIGN KEY (atendido_por) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: pedidos_lgpd pedidos_lgpd_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.pedidos_lgpd
    ADD CONSTRAINT pedidos_lgpd_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: perfis_estudo perfis_estudo_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.perfis_estudo
    ADD CONSTRAINT perfis_estudo_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: perfis_estudo perfis_estudo_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.perfis_estudo
    ADD CONSTRAINT perfis_estudo_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: planos_precos planos_precos_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.planos_precos
    ADD CONSTRAINT planos_precos_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: questao_assuntos questao_assuntos_assunto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questao_assuntos
    ADD CONSTRAINT questao_assuntos_assunto_id_fkey FOREIGN KEY (assunto_id) REFERENCES public.assuntos(id) ON DELETE CASCADE;


--
-- Name: questao_assuntos questao_assuntos_questao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questao_assuntos
    ADD CONSTRAINT questao_assuntos_questao_id_fkey FOREIGN KEY (questao_id) REFERENCES public.questoes(id) ON DELETE CASCADE;


--
-- Name: questoes questoes_banca_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questoes
    ADD CONSTRAINT questoes_banca_id_fkey FOREIGN KEY (banca_id) REFERENCES public.bancas(id) ON DELETE SET NULL;


--
-- Name: questoes questoes_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questoes
    ADD CONSTRAINT questoes_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: questoes questoes_edital_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questoes
    ADD CONSTRAINT questoes_edital_id_fkey FOREIGN KEY (edital_id) REFERENCES public.editais(id) ON DELETE SET NULL;


--
-- Name: realizacoes_simulado realizacoes_simulado_simulado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.realizacoes_simulado
    ADD CONSTRAINT realizacoes_simulado_simulado_id_fkey FOREIGN KEY (simulado_id) REFERENCES public.simulados(id) ON DELETE RESTRICT;


--
-- Name: realizacoes_simulado realizacoes_simulado_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.realizacoes_simulado
    ADD CONSTRAINT realizacoes_simulado_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: reportes_erro reportes_erro_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reportes_erro
    ADD CONSTRAINT reportes_erro_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: reportes_erro reportes_erro_questao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reportes_erro
    ADD CONSTRAINT reportes_erro_questao_id_fkey FOREIGN KEY (questao_id) REFERENCES public.questoes(id) ON DELETE CASCADE;


--
-- Name: reportes_erro reportes_erro_resolvido_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reportes_erro
    ADD CONSTRAINT reportes_erro_resolvido_por_fkey FOREIGN KEY (resolvido_por) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: reportes_erro reportes_erro_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reportes_erro
    ADD CONSTRAINT reportes_erro_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: respostas respostas_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.respostas
    ADD CONSTRAINT respostas_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: respostas respostas_questao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.respostas
    ADD CONSTRAINT respostas_questao_id_fkey FOREIGN KEY (questao_id) REFERENCES public.questoes(id) ON DELETE RESTRICT;


--
-- Name: respostas respostas_sessao_treino_livre_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.respostas
    ADD CONSTRAINT respostas_sessao_treino_livre_id_fkey FOREIGN KEY (sessao_treino_livre_id) REFERENCES public.sessoes_treino_livre(id) ON DELETE SET NULL;


--
-- Name: respostas_simulado respostas_simulado_questao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.respostas_simulado
    ADD CONSTRAINT respostas_simulado_questao_id_fkey FOREIGN KEY (questao_id) REFERENCES public.questoes(id) ON DELETE RESTRICT;


--
-- Name: respostas_simulado respostas_simulado_realizacao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.respostas_simulado
    ADD CONSTRAINT respostas_simulado_realizacao_id_fkey FOREIGN KEY (realizacao_id) REFERENCES public.realizacoes_simulado(id) ON DELETE CASCADE;


--
-- Name: respostas respostas_tarefa_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.respostas
    ADD CONSTRAINT respostas_tarefa_id_fkey FOREIGN KEY (tarefa_id) REFERENCES public.tarefas(id) ON DELETE SET NULL;


--
-- Name: respostas respostas_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.respostas
    ADD CONSTRAINT respostas_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: sessoes_treino_livre sessoes_treino_livre_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessoes_treino_livre
    ADD CONSTRAINT sessoes_treino_livre_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: sessoes_treino_livre sessoes_treino_livre_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessoes_treino_livre
    ADD CONSTRAINT sessoes_treino_livre_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: sessoes sessoes_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessoes
    ADD CONSTRAINT sessoes_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: simulado_estatisticas simulado_estatisticas_simulado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulado_estatisticas
    ADD CONSTRAINT simulado_estatisticas_simulado_id_fkey FOREIGN KEY (simulado_id) REFERENCES public.simulados(id) ON DELETE CASCADE;


--
-- Name: simulado_itens simulado_itens_questao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulado_itens
    ADD CONSTRAINT simulado_itens_questao_id_fkey FOREIGN KEY (questao_id) REFERENCES public.questoes(id) ON DELETE RESTRICT;


--
-- Name: simulado_itens simulado_itens_simulado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulado_itens
    ADD CONSTRAINT simulado_itens_simulado_id_fkey FOREIGN KEY (simulado_id) REFERENCES public.simulados(id) ON DELETE CASCADE;


--
-- Name: simulados_avulsos_comprados simulados_avulsos_comprados_pagamento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulados_avulsos_comprados
    ADD CONSTRAINT simulados_avulsos_comprados_pagamento_id_fkey FOREIGN KEY (pagamento_id) REFERENCES public.pagamentos(id) ON DELETE SET NULL;


--
-- Name: simulados_avulsos_comprados simulados_avulsos_comprados_simulado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulados_avulsos_comprados
    ADD CONSTRAINT simulados_avulsos_comprados_simulado_id_fkey FOREIGN KEY (simulado_id) REFERENCES public.simulados(id) ON DELETE RESTRICT;


--
-- Name: simulados_avulsos_comprados simulados_avulsos_comprados_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulados_avulsos_comprados
    ADD CONSTRAINT simulados_avulsos_comprados_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: simulados simulados_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulados
    ADD CONSTRAINT simulados_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- Name: tarefa_questoes tarefa_questoes_questao_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tarefa_questoes
    ADD CONSTRAINT tarefa_questoes_questao_id_fkey FOREIGN KEY (questao_id) REFERENCES public.questoes(id) ON DELETE CASCADE;


--
-- Name: tarefa_questoes tarefa_questoes_tarefa_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tarefa_questoes
    ADD CONSTRAINT tarefa_questoes_tarefa_id_fkey FOREIGN KEY (tarefa_id) REFERENCES public.tarefas(id) ON DELETE CASCADE;


--
-- Name: tarefas tarefas_assunto_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tarefas
    ADD CONSTRAINT tarefas_assunto_id_fkey FOREIGN KEY (assunto_id) REFERENCES public.assuntos(id) ON DELETE RESTRICT;


--
-- Name: tarefas tarefas_cronograma_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tarefas
    ADD CONSTRAINT tarefas_cronograma_id_fkey FOREIGN KEY (cronograma_id) REFERENCES public.cronogramas(id) ON DELETE CASCADE;


--
-- Name: tarefas tarefas_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tarefas
    ADD CONSTRAINT tarefas_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: voucher_usos voucher_usos_pagamento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.voucher_usos
    ADD CONSTRAINT voucher_usos_pagamento_id_fkey FOREIGN KEY (pagamento_id) REFERENCES public.pagamentos(id) ON DELETE SET NULL;


--
-- Name: voucher_usos voucher_usos_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.voucher_usos
    ADD CONSTRAINT voucher_usos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: voucher_usos voucher_usos_voucher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.voucher_usos
    ADD CONSTRAINT voucher_usos_voucher_id_fkey FOREIGN KEY (voucher_id) REFERENCES public.vouchers(id) ON DELETE RESTRICT;


--
-- Name: vouchers vouchers_concurso_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vouchers
    ADD CONSTRAINT vouchers_concurso_id_fkey FOREIGN KEY (concurso_id) REFERENCES public.concursos(id) ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

