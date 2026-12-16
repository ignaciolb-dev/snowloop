import { DomainError } from './errors';
export type BookingStatus = 'REQUESTED' | 'AWAITING_PAYMENT' | 'CONFIRMED' | 'ACTIVE' | 'UNDER_REVIEW' | 'COMPLETED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';
export type BookingEvent = 'ACCEPT' | 'REJECT' | 'EXPIRE' | 'PAY' | 'CANCEL' | 'DELIVER' | 'RETURN' | 'CLOSE';
const T: Record<BookingStatus, Partial<Record<BookingEvent, BookingStatus>>> = {
  REQUESTED: { ACCEPT: 'AWAITING_PAYMENT', REJECT: 'REJECTED', EXPIRE: 'EXPIRED', CANCEL: 'CANCELLED' },
  AWAITING_PAYMENT: { PAY: 'CONFIRMED', EXPIRE: 'EXPIRED', CANCEL: 'CANCELLED' },
  CONFIRMED: { DELIVER: 'ACTIVE', CANCEL: 'CANCELLED' },
  ACTIVE: { RETURN: 'UNDER_REVIEW' },
  UNDER_REVIEW: { CLOSE: 'COMPLETED' },
  COMPLETED: {}, REJECTED: {}, EXPIRED: {}, CANCELLED: {},
};
export function transition(s: BookingStatus, e: BookingEvent): BookingStatus {
  const n = T[s][e];
  if (!n) throw new DomainError('E-25');
  return n;
}
export const canDo = (s: BookingStatus, e: BookingEvent) => !!T[s][e];
export const isTerminal = (s: BookingStatus) => Object.keys(T[s]).length === 0;
// Estados que ocupan el calendario: aceptada pendiente de pago = retenido; confirmada en adelante = ocupado.
export const HOLDING: BookingStatus[] = ['AWAITING_PAYMENT'];
export const OCCUPYING: BookingStatus[] = ['CONFIRMED', 'ACTIVE', 'UNDER_REVIEW'];
