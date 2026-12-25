-- Discursivas como tipo de questão (req-018a, AD-016).
-- Só o valor novo: o Postgres não usa um valor de enum na mesma transação que o criou,
-- e o CHECK que o cita vem na migration 6_discursivas_em_questoes.
ALTER TYPE tipo_questao ADD VALUE 'discursiva';
