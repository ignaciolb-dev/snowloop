// Pasarela de pago. La interfaz es la misma que usará Stripe; esta implementación es simulada y no mueve dinero.
export type CardToken = 'tok_ok' | 'tok_declined' | 'tok_hold_fails' | string;
export interface PaymentGateway {
  charge(a: { amountCents: number; card: CardToken; key: string }): { ok: boolean; ref: string };
  authorize(a: { amountCents: number; card: CardToken; key: string }): { ok: boolean; ref: string };
  capture(ref: string, amountCents: number): { ok: boolean };
  release(ref: string): { ok: boolean };
  refund(ref: string, amountCents: number): { ok: boolean };
}
export class FakeGateway implements PaymentGateway {
  private seen = new Map<string, { ok: boolean; ref: string }>();
  private n = 0;
  charge(a: { amountCents: number; card: CardToken; key: string }) {
    const prev = this.seen.get(a.key); if (prev) return prev; // idempotencia: sin cargos dobles
    const r = { ok: a.card !== 'tok_declined', ref: 'ch_' + ++this.n }; if (r.ok) this.seen.set(a.key, r); return r; // solo se recuerdan los cobros correctos: un reintento con otra tarjeta es un intento nuevo
  }
  authorize(a: { amountCents: number; card: CardToken; key: string }) {
    const prev = this.seen.get(a.key); if (prev) return prev;
    const r = { ok: a.card !== 'tok_declined' && a.card !== 'tok_hold_fails', ref: 'au_' + ++this.n }; if (r.ok) this.seen.set(a.key, r); return r;
  }
  capture() { return { ok: true }; } release() { return { ok: true }; } refund() { return { ok: true }; }
}
