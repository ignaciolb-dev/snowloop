// Fechas de alquiler como "AAAA-MM-DD". Los días son naturales con ambos extremos incluidos (RN-02).
export const HOUR = 3600_000;
export function dayNumber(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error('Fecha no válida: ' + iso);
  return Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400_000);
}
export function isoFromDayNumber(n: number): string { return new Date(n * 86400_000).toISOString().slice(0, 10); }
export function rentalDays(start: string, end: string): number {
  const d = dayNumber(end) - dayNumber(start) + 1;
  if (d < 1) throw new Error('El fin no puede ser anterior al inicio');
  return d;
}
export function daysOf(start: string, end: string): string[] {
  const out: string[] = [];
  for (let n = dayNumber(start); n <= dayNumber(end); n++) out.push(isoFromDayNumber(n));
  return out;
}
export function addDays(iso: string, k: number): string { return isoFromDayNumber(dayNumber(iso) + k); }
// Instante de entrega: fecha de inicio + hora "HH:MM" (hora local de la estación, tratada como UTC en pruebas).
export function deliveryInstant(startDate: string, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(dayNumber(startDate) * 86400_000 + (h * 60 + m) * 60_000);
}
