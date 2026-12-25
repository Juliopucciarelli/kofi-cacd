-- Discursivas em questoes (req-018a, AD-016, IMPQ-31).

-- R14: as tabelas de discursivas estavam vazias nas duas bases; nada some sem aviso.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM discursivas_questoes) OR EXISTS (SELECT 1 FROM discursivas_submissoes) THEN
    RAISE EXCEPTION 'discursivas_questoes ou discursivas_submissoes tem linhas: migre os dados antes de remover a tabela';
  END IF;
END $$;

-- IMPQ-27: as colunas do pacote de cada discursiva; nulas numa questão objetiva.
ALTER TABLE questoes
  ADD COLUMN padrao_resposta text,
  ADD COLUMN disciplina varchar(64),
  ADD COLUMN tipo_tarefa varchar(80),
  ADD COLUMN idioma_resposta varchar(24),
  ADD COLUMN limite_oficial varchar(120),
  ADD COLUMN valor_pontos numeric(5,2),
  ADD COLUMN nota_atualizacao_2026 text,
  ADD COLUMN rubrica_analitica_nc jsonb,
  ADD COLUMN avaliacao_linguistica_banca jsonb,
  ADD COLUMN cinco_versoes_ancora jsonb,
  ALTER COLUMN gabarito DROP NOT NULL,
  DROP CONSTRAINT ck_questoes_me_alternativas,
  DROP CONSTRAINT questoes_gabarito_check;

-- N7: a discursiva sem gabarito e com o pacote completo; a objetiva com gabarito e sem nada da discursiva.
-- O COALESCE recusa o NULL: um CHECK que dá NULL aceitaria a linha.
ALTER TABLE questoes ADD CONSTRAINT ck_questoes_por_tipo CHECK (COALESCE(
  CASE
    WHEN tipo = 'discursiva' THEN
      gabarito IS NULL AND alternativas_me IS NULL
      AND padrao_resposta IS NOT NULL AND disciplina IS NOT NULL AND tipo_tarefa IS NOT NULL
      AND jsonb_typeof(rubrica_analitica_nc) = 'array'
      AND jsonb_typeof(avaliacao_linguistica_banca) = 'object'
      AND jsonb_typeof(cinco_versoes_ancora) = 'array'
    ELSE
      gabarito IN ('C', 'E', 'A', 'B', 'D', 'X')
      AND (tipo = 'certo_errado' OR jsonb_typeof(alternativas_me) = 'array')
      AND padrao_resposta IS NULL AND disciplina IS NULL AND tipo_tarefa IS NULL AND idioma_resposta IS NULL
      AND limite_oficial IS NULL AND valor_pontos IS NULL AND nota_atualizacao_2026 IS NULL
      AND rubrica_analitica_nc IS NULL AND avaliacao_linguistica_banca IS NULL AND cinco_versoes_ancora IS NULL
  END,
  false
));

-- Cada correção de discursiva aponta para a questão (Q22).
ALTER TABLE discursivas_submissoes DROP CONSTRAINT discursivas_submissoes_discursiva_questao_id_fkey;
ALTER TABLE discursivas_submissoes RENAME COLUMN discursiva_questao_id TO questao_id;
ALTER TABLE discursivas_submissoes
  ADD CONSTRAINT discursivas_submissoes_questao_id_fkey FOREIGN KEY (questao_id) REFERENCES questoes(id) ON DELETE RESTRICT;

-- Leva o gatilho, o índice, a unique e as FKs da tabela.
DROP TABLE discursivas_questoes;
