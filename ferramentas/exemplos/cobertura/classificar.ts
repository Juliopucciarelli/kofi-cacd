export function classificar(nota: number): string {
  if (nota < 0) {
    throw new Error('nota negativa');
  }
  if (nota < 40) {
    return 'A';
  }
  if (nota < 60) {
    return 'B';
  }
  if (nota < 75) {
    return 'C';
  }
  if (nota <= 100) {
    return 'D';
  }
  throw new Error('nota acima de 100');
}
