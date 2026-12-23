import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';

const FUSO = 'America/Sao_Paulo';

/** Momento no horário de Brasília, como `15/01/2027 às 14:30`, qualquer que seja o fuso do computador. */
export function formatarDataHora(instante: Date): string {
  return format(new TZDate(instante, FUSO), "dd/MM/yyyy 'às' HH:mm");
}
