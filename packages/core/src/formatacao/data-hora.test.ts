import { describe, expect, it } from 'vitest';
import { formatarDataHora } from './data-hora.ts';

describe('formatarDataHora', () => {
  it('ADMAUTH-17 mostra o momento no horário de Brasília, como "dd/mm/aaaa às hh:mm"', () => {
    expect(formatarDataHora(new Date('2027-01-15T17:30:00Z'))).toBe('15/01/2027 às 14:30');
  });

  it('ADMAUTH-17 a virada do dia segue Brasília, não UTC', () => {
    expect(formatarDataHora(new Date('2027-01-16T02:05:00Z'))).toBe('15/01/2027 às 23:05');
  });
});
