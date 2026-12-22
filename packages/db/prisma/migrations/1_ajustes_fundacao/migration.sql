-- Ajustes da fundação sobre a linha de base da kofi (req-000a-fundacao, design.md "Data Models").

-- UUID v7 em SQL, só para as linhas que já existem em configuracoes; removida no fim desta migration.
CREATE FUNCTION kofi_uuid_v7_migracao() RETURNS uuid LANGUAGE sql VOLATILE AS $$
  SELECT encode(
    set_bit(set_bit(overlay(uuid_send(gen_random_uuid())
      PLACING substring(int8send(floor(extract(epoch FROM clock_timestamp()) * 1000)::bigint) FROM 3)
      FROM 1 FOR 6), 52, 1), 53, 1),
    'hex')::uuid
$$;

-- configuracoes por concurso (Q2-1, BASE-19 a BASE-21)
ALTER TABLE configuracoes DROP CONSTRAINT configuracoes_pkey;
ALTER TABLE configuracoes ADD COLUMN id uuid;
UPDATE configuracoes SET id = kofi_uuid_v7_migracao();
ALTER TABLE configuracoes ALTER COLUMN id SET NOT NULL, ADD CONSTRAINT configuracoes_pkey PRIMARY KEY (id);
ALTER TABLE configuracoes ADD CONSTRAINT uq_configuracoes_chave_concurso UNIQUE NULLS NOT DISTINCT (chave, concurso_id);

DROP FUNCTION kofi_uuid_v7_migracao();

-- ids só pela aplicação, em UUID v7 (Q2-3, AD-001, BASE-16, BASE-17)
DO $$
DECLARE
  coluna record;
BEGIN
  FOR coluna IN
    SELECT table_name FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'id' AND column_default = 'gen_random_uuid()'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN id DROP DEFAULT', coluna.table_name);
  END LOOP;
END $$;

-- Better Auth (roteiro, item 25): senha do Admin fica em contas.password (BASE-18)
ALTER TABLE contas ADD COLUMN password text, ADD COLUMN refresh_token_expires_at timestamptz;
ALTER TABLE usuarios DROP COLUMN senha_hash_argon2;

-- dados fiscais cifrados em AES-256-GCM (NFR-008, BASE-14, N10, R15)
ALTER TABLE dados_fiscais_usuario
  ALTER COLUMN cep TYPE text,
  ALTER COLUMN endereco_numero TYPE text,
  ALTER COLUMN telefone TYPE text;
ALTER TABLE dados_fiscais_usuario
  ADD CONSTRAINT ck_dados_fiscais_cifrados CHECK (
    cpf_ciphertext LIKE 'v1:%' AND cep LIKE 'v1:%' AND endereco_numero LIKE 'v1:%'
    AND (telefone IS NULL OR telefone LIKE 'v1:%'));

-- rate-limit no Postgres (Q2-2, AD-004, BASE-30, BASE-39, BASE-47)
CREATE TABLE limites_requisicao (
  chave varchar(200) PRIMARY KEY,
  contagem integer NOT NULL,
  janela_inicio timestamptz NOT NULL,
  janela_fim timestamptz NOT NULL
);
CREATE INDEX idx_limites_requisicao_fim ON limites_requisicao (janela_fim);

-- sineta (roteiro, item 25, BASE-13)
CREATE TABLE notificacoes (
  id uuid PRIMARY KEY,
  usuario_id uuid NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  concurso_id uuid NOT NULL REFERENCES concursos(id) ON DELETE CASCADE,
  tipo varchar(60) NOT NULL,
  titulo varchar(200) NOT NULL,
  corpo text NOT NULL,
  link text,
  lida_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_notificacoes_usuario ON notificacoes (usuario_id, concurso_id, created_at DESC);

-- convites de admin (roteiro, item 25, BASE-13; regras na 015)
CREATE TABLE convites_admin (
  id uuid PRIMARY KEY,
  email varchar(255) NOT NULL,
  token_hash char(64) NOT NULL UNIQUE,
  expira_em timestamptz NOT NULL,
  aceito_em timestamptz,
  criado_por uuid REFERENCES usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
