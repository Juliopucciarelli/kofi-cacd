-- req-023a, AD-019: cada concurso vende 2 Passaportes com um preço cheio; o Pix tem desconto por concurso;
-- os juros do cartão são do Asaas. Saem a tabela de acréscimo e as colunas de 12x fixo, cartão fixo e
-- parcelas máximas (Q13, Q14); os 10 avulsos ficam inativos até a próxima onda (Q7).
ALTER TABLE planos_precos
  DROP COLUMN preco_12x_fixo_centavos,
  DROP COLUMN preco_cartao_fixo_centavos,
  DROP COLUMN parcelas_max,
  ADD CONSTRAINT planos_precos_preco_vista_maximo_check CHECK (preco_vista_centavos <= 10000000);

DROP TABLE parcelamento_acrescimos;

ALTER TABLE concursos
  ADD COLUMN desconto_pix_pontos_base smallint NOT NULL DEFAULT 0,
  ADD CONSTRAINT concursos_desconto_pix_check CHECK (desconto_pix_pontos_base BETWEEN 0 AND 5000);

UPDATE planos_precos SET ativo = false, updated_at = now() WHERE tipo_produto <> 'passaporte';
