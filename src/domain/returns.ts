import { HOUR } from './dates';
export const INCIDENT_AFTER_HOURS = 48;   // sin devolver pasadas 48 h → incidencia y captura
export const CLAIM_WINDOW_HOURS = 48;     // reclamación de daños tras la recepción
export const INVOICE_DAYS = 21;
export interface LateResult { lateDays: number; lateFeeCents: number; openIncident: boolean; captureDeposit: boolean; }
// Cada día extra se cobra a su precio; pasadas 48 h se abre incidencia y se captura la fianza.
export function lateness(dueAt: Date, now: Date, perDayCents: number): LateResult {
  const h = (now.getTime() - dueAt.getTime()) / HOUR;
  if (h <= 0) return { lateDays: 0, lateFeeCents: 0, openIncident: false, captureDeposit: false };
  const lateDays = Math.ceil(h / 24);
  const over = h >= INCIDENT_AFTER_HOURS;
  return { lateDays, lateFeeCents: lateDays * perDayCents, openIncident: over, captureDeposit: over };
}
export const claimDeadline = (receivedAt: Date) => new Date(receivedAt.getTime() + CLAIM_WINDOW_HOURS * HOUR);
// RN-15: si la reclamación acaba después de que venza la retención, hay que capturar antes (y devolver si no hay caso).
export const mustCaptureBeforeHoldExpiry = (claimEnd: Date, holdExpiresAt: Date) => claimEnd.getTime() > holdExpiresAt.getTime();
// RN-16 / RN-17: con factura se descuenta el coste y se devuelve el resto; sin factura en 21 días, se devuelve todo.
export function settleDeposit(depositCents: number, invoiceCents: number | null, incidentAt: Date, now: Date): { toOwnerCents: number; refundCents: number; pending: boolean } {
  if (invoiceCents !== null) {
    const toOwner = Math.min(invoiceCents, depositCents);
    return { toOwnerCents: toOwner, refundCents: depositCents - toOwner, pending: false };
  }
  const waited = (now.getTime() - incidentAt.getTime()) / (24 * HOUR);
  if (waited >= INVOICE_DAYS) return { toOwnerCents: 0, refundCents: depositCents, pending: false };
  return { toOwnerCents: 0, refundCents: 0, pending: true };
}
