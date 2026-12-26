-- req-018a, IMPQ-32 (Q33): 161 questões oficiais trazem o caderno com mais de 160 caracteres (até 185).
-- Só alarga varchar: nenhum valor existente muda.
ALTER TABLE questoes ALTER COLUMN caderno TYPE varchar(255);
