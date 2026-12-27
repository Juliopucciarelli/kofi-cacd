-- req-019a, Q18: o título da apostila não tem limite de tamanho (decisão do dono).
-- Só alarga o tipo: nenhum valor existente muda.
ALTER TABLE conteudos ALTER COLUMN titulo TYPE text;
