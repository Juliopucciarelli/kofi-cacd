-- req-011a, AD-021: o concurso que o aluno escolheu no primeiro acesso.
-- Coluna nova e nula: nenhum valor existente muda; quem já tem conta ganha o concurso no próximo acesso.
ALTER TABLE usuarios ADD COLUMN concurso_escolhido_id uuid;
ALTER TABLE usuarios
  ADD CONSTRAINT usuarios_concurso_escolhido_id_fkey FOREIGN KEY (concurso_escolhido_id) REFERENCES concursos(id) ON DELETE SET NULL;
