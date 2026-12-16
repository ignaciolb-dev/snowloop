import { HOUR } from './dates';
import { DomainError } from './errors';
export const MIN_LEAD_HOURS = 24;          // RN-18
export const LAST_MINUTE_HOURS = 72;       // RN-19
export const MAX_ADVANCE_DAYS = 60;        // RN-08
export const OWNER_RESPONSE_HOURS = 24;    // RN-07
export const PAYMENT_HOURS = 24;           // RN-04
export const LAST_MINUTE_OWNER_HOURS = 10; // acordado 16-12
export const LAST_MINUTE_PAYMENT_HOURS = 4;// acordado 16-12

export function assertRequestWindow(deliveryAt: Date, now: Date): void {
  const lead = (deliveryAt.getTime() - now.getTime()) / HOUR;
  if (lead < MIN_LEAD_HOURS) throw new DomainError('E-36');
  if (lead > MAX_ADVANCE_DAYS * 24) throw new DomainError('E-11');
}
export const isLastMinute = (deliveryAt: Date, now: Date) => (deliveryAt.getTime() - now.getTime()) / HOUR < LAST_MINUTE_HOURS;

export function requestExpiry(deliveryAt: Date, now: Date): Date {
  const h = isLastMinute(deliveryAt, now) ? LAST_MINUTE_OWNER_HOURS : OWNER_RESPONSE_HOURS;
  return new Date(Math.min(now.getTime() + h * HOUR, deliveryAt.getTime()));
}
export function paymentExpiry(deliveryAt: Date, acceptedAt: Date, requestedAt: Date): Date {
  const h = isLastMinute(deliveryAt, requestedAt) ? LAST_MINUTE_PAYMENT_HOURS : PAYMENT_HOURS;
  return new Date(Math.min(acceptedAt.getTime() + h * HOUR, deliveryAt.getTime()));
}
// Última hora: pago y fianza se confirman a la vez y no hay cancelación gratuita.
export const lastMinuteRules = (deliveryAt: Date, requestedAt: Date) =>
  isLastMinute(deliveryAt, requestedAt) ? { depositWithPayment: true, freeCancellation: false } : { depositWithPayment: false, freeCancellation: true };
