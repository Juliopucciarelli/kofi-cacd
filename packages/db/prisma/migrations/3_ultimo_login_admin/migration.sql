-- Último acesso do admin, mostrado na lista de administradores (req-015-auth-admin, ADMAUTH-06 e ADMAUTH-30).
-- Nulo: nunca entrou.
ALTER TABLE usuarios ADD COLUMN ultimo_login_em TIMESTAMPTZ NULL;
