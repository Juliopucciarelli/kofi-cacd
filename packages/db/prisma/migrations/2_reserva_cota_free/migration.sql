-- Reserva da cota Free durante a chamada de IA (req-029-controle-acesso, design.md "Migration").
-- Nulo: consumo confirmado. Data futura: reserva valendo. Data passada: reserva vencida, que não conta.
ALTER TABLE consumo_free ADD COLUMN reservado_ate TIMESTAMPTZ NULL;
