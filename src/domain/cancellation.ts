import { HOUR } from './dates';
// Política 4.4 [P]. Reparto del importe pagado.
export type CancelCause = 'RENTER_CANCELS' | 'RENTER_NO_SHOW' | 'OWNER_CANCELS' | 'OWNER_NO_SHOW';
export interface Settlement { refundCents: number; ownerCents: number; snowloopCents: number; }
export const FREE_CANCEL_HOURS = 72;
export function settleCancellation(cause: CancelCause, rentalCents: number, feeCents: number, deliveryAt: Date, now: Date): Settlement {
  if (cause === 'OWNER_CANCELS' || cause === 'OWNER_NO_SHOW') return { refundCents: rentalCents + feeCents, ownerCents: 0, snowloopCents: 0 };
  if (cause === 'RENTER_NO_SHOW') return { refundCents: 0, ownerCents: rentalCents, snowloopCents: feeCents };
  const hoursBefore = (deliveryAt.getTime() - now.getTime()) / HOUR;
  if (hoursBefore >= FREE_CANCEL_HOURS) return { refundCents: rentalCents + feeCents, ownerCents: 0, snowloopCents: 0 };
  const refund = Math.floor(rentalCents / 2);
  return { refundCents: refund, ownerCents: rentalCents - refund, snowloopCents: feeCents };
}
