import { rentalDays } from './dates';
// Todos los importes en céntimos de euro.
export const FEE_RATE = 0.02;          // 2 % en entrega en mano
export const FEE_MIN_CENTS = 300;      // mínimo 3 € por reserva

export function managementFee(rentalCents: number): number {
  if (rentalCents <= 0) return 0;
  return Math.max(Math.round(rentalCents * FEE_RATE), FEE_MIN_CENTS);
}
export interface Quote { days: number; perDayCents: number; rentalCents: number; feeCents: number; totalCents: number; }
// perDayCents: suma de los precios por día de todos los artículos de la reserva (RN-09).
export function quote(start: string, end: string, perDayCents: number): Quote {
  const days = rentalDays(start, end);
  const rentalCents = days * perDayCents;
  const feeCents = managementFee(rentalCents);
  return { days, perDayCents, rentalCents, feeCents, totalCents: rentalCents + feeCents };
}
export const eur = (cents: number) =>
  (cents / 100).toLocaleString('es-ES', { minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }) + ' €';
