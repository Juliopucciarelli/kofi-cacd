-- Importação da árvore do edital (req-017a-arvore-carga-edital).

-- A vw_atlas lê assuntos.nome; o Postgres recusa mudar o tipo da coluna com a view de pé.
DROP MATERIALIZED VIEW vw_atlas;

-- ARVORE-17: o nome literal do edital chega a 367 caracteres.
ALTER TABLE assuntos ALTER COLUMN nome TYPE varchar(1000);

-- N2: subtópico (nível 3) sempre com faixa. O CHECK de 0_init limita a letra a A-D, mas aceita nulo.
ALTER TABLE assuntos ADD CONSTRAINT assuntos_subtopico_com_faixa_check
  CHECK (nivel_arvore <> 3 OR faixa_incidencia_ref IS NOT NULL);

-- O CSV confirmado fica guardado para auditoria (ARVORE-29); o avanço do job em pacotes (ARVORE-25).
ALTER TABLE importacoes
  ADD COLUMN conteudo text,
  ADD COLUMN pacotes_total integer NOT NULL DEFAULT 0,
  ADD COLUMN pacotes_processados integer NOT NULL DEFAULT 0,
  ADD COLUMN linhas_mantidas integer NOT NULL DEFAULT 0,
  ADD CONSTRAINT importacoes_status_check CHECK (status IN ('pendente', 'em_andamento', 'concluida', 'falhou'));

-- Uma importação em andamento por concurso e tipo (ARVORE-20, ARVORE-27).
CREATE UNIQUE INDEX uq_importacoes_uma_em_andamento
  ON importacoes (concurso_id, tipo_ativo) WHERE status = 'em_andamento';

-- AD-014: a faixa vem do CSV (faixa_incidencia_ref); a view só a expõe. Mesmas colunas de 0_init.
CREATE MATERIALIZED VIEW vw_atlas AS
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
            a.faixa_incidencia_ref,
            sum(a.incidencia_propria) OVER (PARTITION BY a.concurso_id) AS total_concurso,
            sum(a.incidencia_propria) OVER (PARTITION BY a.concurso_id ORDER BY a.incidencia_propria DESC, a.ordem_edital, a.codigo ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS acumulado_concurso
           FROM assuntos a
          WHERE ((a.nivel_arvore = 3) AND (a.ativo = true) AND (a.escopo_fase <> '2a_fase_exclusiva'::escopo_fase_assunto))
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
    faixa_incidencia_ref AS faixa_incidencia
   FROM folhas f
  WITH NO DATA;

CREATE UNIQUE INDEX uq_vw_atlas_assunto_id ON vw_atlas USING btree (assunto_id);
CREATE INDEX idx_vw_atlas_concurso_faixa ON vw_atlas USING btree (concurso_id, faixa_incidencia);
