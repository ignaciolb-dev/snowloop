import { addDays, daysOf } from './dates';
import { BookingStatus, HOLDING, OCCUPYING } from './lifecycle';
export type DayState = 'LIBRE' | 'RETENIDO' | 'OCUPADO' | 'BLOQUEADO';
export interface BookedRange { start: string; end: string; status: BookingStatus; }
// Calendario de un anuncio. `prepDays`: margen de preparación tras cada alquiler (días ocupados).
export function dayStates(blocked: string[], bookings: BookedRange[], prepDays = 0): Map<string, DayState> {
  const m = new Map<string, DayState>();
  for (const d of blocked) m.set(d, 'BLOQUEADO');
  for (const b of bookings) {
    const state: DayState | null = OCCUPYING.includes(b.status) ? 'OCUPADO' : HOLDING.includes(b.status) ? 'RETENIDO' : null;
    if (!state) continue;
    for (const d of daysOf(b.start, addDays(b.end, prepDays))) {
      if (m.get(d) !== 'OCUPADO') m.set(d, state);
    }
  }
  return m;
}
export function isFree(blocked: string[], bookings: BookedRange[], start: string, end: string, prepDays = 0, today?: string): boolean {
  if (today && start < today) return false;
  const st = dayStates(blocked, bookings, prepDays);
  return daysOf(start, end).every((d) => !st.has(d));
}
// RN-03: al aceptar una solicitud se rechazan las pendientes que se solapan.
export function overlaps(a: { start: string; end: string }, b: { start: string; end: string }, prepDays = 0): boolean {
  return a.start <= addDays(b.end, prepDays) && b.start <= addDays(a.end, prepDays);
}
