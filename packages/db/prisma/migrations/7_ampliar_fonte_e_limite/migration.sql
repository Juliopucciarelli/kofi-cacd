-- req-018a, IMPQ-32 (Q30): o rótulo e o limite oficial das 447 discursivas passam dos 40 e dos 120 caracteres.
-- Só alarga varchar: nenhum valor existente muda.
ALTER TABLE questoes
  ALTER COLUMN questao_fonte TYPE varchar(80),
  ALTER COLUMN limite_oficial TYPE varchar(255);
