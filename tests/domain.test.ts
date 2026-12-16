import { describe, it, expect } from 'vitest';
import * as D from '@/domain';
const at = (s: string) => new Date(s + 'Z');

describe('precio y gestión', () => {
  it('3 días × 20 € = 60 € + 3 € = 63 € (ejemplo del documento)', () => {
    const q = D.quote('2027-01-10', '2027-01-12', 2000);
    expect(q).toMatchObject({ days: 3, rentalCents: 6000, feeCents: 300, totalCents: 6300 });
  });
  it('2 % por encima del mínimo y mínimo de 3 € por debajo', () => {
    expect(D.managementFee(20000)).toBe(400);
    expect(D.managementFee(1000)).toBe(300);
    expect(D.managementFee(15000)).toBe(300);
    expect(D.managementFee(15001)).toBe(300);
    expect(D.managementFee(16000)).toBe(320);
  });
  it('un día cuenta con ambos extremos', () => { expect(D.rentalDays('2027-01-10', '2027-01-10')).toBe(1); });
  it('rechaza un fin anterior al inicio', () => { expect(() => D.rentalDays('2027-01-12', '2027-01-10')).toThrow(); });
  it('formatea euros sin céntimos redondos', () => { expect(D.eur(6300)).toBe('63 €'); expect(D.eur(1250)).toContain('12,5'); });
});

describe('fianza', () => {
  it('máximo = 80 % × precio nuevo × factores', () => {
    expect(D.maxDeposit({ category: 'esquis', newPriceCents: 50000, seasons: 2, condition: 'bueno' })).toBe(Math.floor(0.8 * 50000 * 0.8 * 0.9));
  });
  it('aplica el tope por categoría y exige factura por encima', () => {
    expect(() => D.maxDeposit({ category: 'casco', newPriceCents: 30000, seasons: 0, condition: 'nuevo' })).toThrowError(/E-18/);
    expect(D.maxDeposit({ category: 'casco', newPriceCents: 30000, seasons: 0, condition: 'nuevo', hasInvoice: true })).toBe(Math.floor(0.8 * 20000 * 0.9));
  });
  it('rechaza una fianza por encima del máximo', () => { expect(() => D.validateDeposit(30000, 28800)).toThrowError(/E-17/); D.validateDeposit(28800, 28800); D.validateDeposit(0, 28800); });
  it('retención hasta 3 días, cobro desde 4', () => {
    expect(D.depositMode(3)).toBe('HOLD'); expect(D.depositMode(4)).toBe('CHARGE'); expect(D.depositMode(1)).toBe('HOLD');
  });
  it('la fianza de la reserva suma las de sus artículos', () => { expect(D.sumDeposits([25000, 12000, 5000])).toBe(42000); });
  it('los factores de antigüedad son los acordados', () => {
    expect([0, 1, 2, 3, 4, 5, 9].map(D.ageFactor)).toEqual([0.9, 0.8, 0.8, 0.6, 0.6, 0.4, 0.4]);
  });
});

describe('cancelaciones', () => {
  const delivery = at('2027-01-15T10:00:00');
  const rental = 6000, fee = 300;
  it('72 h o más: reembolso íntegro', () => {
    expect(D.settleCancellation('RENTER_CANCELS', rental, fee, delivery, at('2027-01-12T10:00:00'))).toEqual({ refundCents: 6300, ownerCents: 0, snowloopCents: 0 });
  });
  it('menos de 72 h: 50 % del alquiler; gestión para Snowloop; resto para el propietario', () => {
    expect(D.settleCancellation('RENTER_CANCELS', rental, fee, delivery, at('2027-01-12T10:01:00'))).toEqual({ refundCents: 3000, ownerCents: 3000, snowloopCents: 300 });
  });
  it('no presentarse: sin reembolso', () => {
    expect(D.settleCancellation('RENTER_NO_SHOW', rental, fee, delivery, delivery)).toEqual({ refundCents: 0, ownerCents: 6000, snowloopCents: 300 });
  });
  it('el propietario cancela o no se presenta: todo el importe', () => {
    for (const c of ['OWNER_CANCELS', 'OWNER_NO_SHOW'] as const) expect(D.settleCancellation(c, rental, fee, delivery, at('2027-01-15T09:00:00')).refundCents).toBe(6300);
  });
  it('nunca se pierde ni se inventa dinero', () => {
    for (const r of [1, 999, 6001, 12345]) for (const c of ['RENTER_CANCELS', 'RENTER_NO_SHOW', 'OWNER_CANCELS'] as const) {
      const f = D.managementFee(r), s = D.settleCancellation(c, r, f, delivery, at('2027-01-14T10:00:00'));
      expect(s.refundCents + s.ownerCents + s.snowloopCents).toBe(r + f);
    }
  });
});

describe('plazos y última hora', () => {
  const delivery = at('2027-01-15T10:00:00');
  it('exige 24 h de antelación (E-36)', () => {
    expect(() => D.assertRequestWindow(delivery, at('2027-01-14T10:01:00'))).toThrowError(/E-36/);
    D.assertRequestWindow(delivery, at('2027-01-14T10:00:00'));
  });
  it('máximo 60 días de antelación (E-11)', () => {
    expect(() => D.assertRequestWindow(delivery, at('2026-11-01T10:00:00'))).toThrowError(/E-11/);
  });
  it('reserva normal: 24 h para responder y 24 h para pagar', () => {
    const now = at('2027-01-05T10:00:00');
    expect(D.requestExpiry(delivery, now)).toEqual(at('2027-01-06T10:00:00'));
    expect(D.paymentExpiry(delivery, at('2027-01-05T12:00:00'), now)).toEqual(at('2027-01-06T12:00:00'));
  });
  it('última hora (<72 h): 10 h y 4 h, nunca más allá de la entrega', () => {
    const now = at('2027-01-13T12:00:00');
    expect(D.isLastMinute(delivery, now)).toBe(true);
    expect(D.requestExpiry(delivery, now)).toEqual(at('2027-01-13T22:00:00'));
    expect(D.paymentExpiry(delivery, at('2027-01-13T13:00:00'), now)).toEqual(at('2027-01-13T17:00:00'));
    expect(D.requestExpiry(delivery, at('2027-01-14T09:00:00')).getTime()).toBeLessThanOrEqual(delivery.getTime());
    expect(D.lastMinuteRules(delivery, now)).toEqual({ depositWithPayment: true, freeCancellation: false });
  });
});

describe('estados de la reserva', () => {
  it('recorrido completo', () => {
    let s: D.BookingStatus = 'REQUESTED';
    for (const e of ['ACCEPT', 'PAY', 'DELIVER', 'RETURN', 'CLOSE'] as const) s = D.transition(s, e);
    expect(s).toBe('COMPLETED');
  });
  it('transiciones no válidas lanzan E-25', () => {
    expect(() => D.transition('REQUESTED', 'PAY')).toThrowError(/E-25/);
    expect(() => D.transition('COMPLETED', 'CANCEL')).toThrowError(/E-25/);
    expect(() => D.transition('ACTIVE', 'CANCEL')).toThrowError(/E-25/);
  });
  it('los estados terminales no admiten ningún evento', () => {
    for (const s of ['COMPLETED', 'REJECTED', 'EXPIRED', 'CANCELLED'] as const) {
      expect(D.isTerminal(s)).toBe(true);
      for (const e of ['ACCEPT', 'REJECT', 'EXPIRE', 'PAY', 'CANCEL', 'DELIVER', 'RETURN', 'CLOSE'] as const) expect(D.canDo(s, e)).toBe(false);
    }
  });
  it('sin pago, la reserva aceptada caduca y no se puede entregar', () => {
    expect(D.transition('AWAITING_PAYMENT', 'EXPIRE')).toBe('EXPIRED');
    expect(() => D.transition('AWAITING_PAYMENT', 'DELIVER')).toThrowError(/E-25/);
  });
});

describe('disponibilidad', () => {
  const bks: D.BookedRange[] = [
    { start: '2027-01-15', end: '2027-01-17', status: 'CONFIRMED' },
    { start: '2027-01-22', end: '2027-01-23', status: 'AWAITING_PAYMENT' },
    { start: '2027-01-26', end: '2027-01-27', status: 'REJECTED' },
  ];
  const blocked = ['2027-01-30'];
  it('distingue libre, retenido, ocupado y bloqueado', () => {
    const st = D.dayStates(blocked, bks);
    expect(st.get('2027-01-16')).toBe('OCUPADO'); expect(st.get('2027-01-22')).toBe('RETENIDO');
    expect(st.get('2027-01-30')).toBe('BLOQUEADO'); expect(st.has('2027-01-26')).toBe(false);
  });
  it('no se puede solicitar sobre días retenidos u ocupados (E-13 en el servicio)', () => {
    expect(D.isFree(blocked, bks, '2027-01-17', '2027-01-18')).toBe(false);
    expect(D.isFree(blocked, bks, '2027-01-22', '2027-01-22')).toBe(false);
    expect(D.isFree(blocked, bks, '2027-01-18', '2027-01-21')).toBe(true);
    expect(D.isFree(blocked, bks, '2027-01-26', '2027-01-27')).toBe(true);
  });
  it('el margen de preparación ocupa días tras el alquiler', () => {
    expect(D.isFree([], bks, '2027-01-18', '2027-01-18', 1)).toBe(false);
    expect(D.isFree([], bks, '2027-01-19', '2027-01-19', 1)).toBe(true);
  });
  it('no admite fechas pasadas', () => { expect(D.isFree([], [], '2027-01-01', '2027-01-02', 0, '2027-01-05')).toBe(false); });
  it('detecta solicitudes solapadas', () => {
    expect(D.overlaps({ start: '2027-01-10', end: '2027-01-12' }, { start: '2027-01-12', end: '2027-01-14' })).toBe(true);
    expect(D.overlaps({ start: '2027-01-10', end: '2027-01-12' }, { start: '2027-01-13', end: '2027-01-14' })).toBe(false);
  });
});

describe('retrasos y cierre de fianza', () => {
  const due = at('2027-01-17T20:00:00');
  it('sin retraso, nada que cobrar', () => { expect(D.lateness(due, at('2027-01-17T19:00:00'), 2000)).toMatchObject({ lateDays: 0, lateFeeCents: 0, openIncident: false }); });
  it('cada día extra a su precio; antes de 48 h sin incidencia', () => {
    expect(D.lateness(due, at('2027-01-18T10:00:00'), 2000)).toEqual({ lateDays: 1, lateFeeCents: 2000, openIncident: false, captureDeposit: false });
    expect(D.lateness(due, at('2027-01-19T10:00:00'), 2000)).toMatchObject({ lateDays: 2, lateFeeCents: 4000, openIncident: false });
  });
  it('a las 48 h se abre incidencia y se captura la fianza', () => {
    expect(D.lateness(due, at('2027-01-19T20:00:00'), 2000)).toMatchObject({ lateDays: 2, openIncident: true, captureDeposit: true });
  });
  it('reclamación de 48 h tras la recepción y captura previa si la retención vence antes', () => {
    const end = D.claimDeadline(at('2027-01-20T12:00:00'));
    expect(end).toEqual(at('2027-01-22T12:00:00'));
    expect(D.mustCaptureBeforeHoldExpiry(end, at('2027-01-22T00:00:00'))).toBe(true);
    expect(D.mustCaptureBeforeHoldExpiry(end, at('2027-01-23T00:00:00'))).toBe(false);
  });
  it('con factura se descuenta el coste y se devuelve el resto', () => {
    expect(D.settleDeposit(25000, 8000, at('2027-01-20T00:00:00'), at('2027-01-25T00:00:00'))).toEqual({ toOwnerCents: 8000, refundCents: 17000, pending: false });
    expect(D.settleDeposit(25000, 40000, at('2027-01-20T00:00:00'), at('2027-01-25T00:00:00'))).toEqual({ toOwnerCents: 25000, refundCents: 0, pending: false });
  });
  it('sin factura: pendiente hasta 21 días y luego se devuelve todo', () => {
    expect(D.settleDeposit(25000, null, at('2027-01-20T00:00:00'), at('2027-02-01T00:00:00'))).toEqual({ toOwnerCents: 0, refundCents: 0, pending: true });
    expect(D.settleDeposit(25000, null, at('2027-01-20T00:00:00'), at('2027-02-10T00:00:00'))).toEqual({ toOwnerCents: 0, refundCents: 25000, pending: false });
  });
});

describe('validaciones y chat', () => {
  const ok = { name: 'Diego', surname: 'R.', email: 'a@b.es', password: '1234567890', over18: true, terms: true };
  it('registro', () => {
    D.validateSignup(ok);
    expect(() => D.validateSignup({ ...ok, over18: false })).toThrowError(/E-35/);
    expect(() => D.validateSignup({ ...ok, terms: false })).toThrowError(/E-04/);
    expect(() => D.validateSignup({ ...ok, password: '123456789' })).toThrowError(/E-08/);
    expect(() => D.validateSignup({ ...ok, email: 'no-es-correo' })).toThrowError(/E-08/);
  });
  const li = { title: 'Esquís all mountain 170', description: 'x'.repeat(40), photos: 3, perDayCents: 2000, truthfulDeclaration: true, ownsGear: true };
  it('anuncio', () => {
    D.validateListing(li);
    expect(() => D.validateListing({ ...li, photos: 2 })).toThrowError(/E-15/);
    expect(() => D.validateListing({ ...li, perDayCents: 50 })).toThrowError(/E-08/);
    expect(() => D.validateListing({ ...li, ownsGear: false })).toThrowError(/E-04/);
  });
  it('el chat oculta contactos antes de confirmar', () => {
    const t = 'Escríbeme a ana@mail.com o al 612 345 678, o en https://x.es, IBAN ES91 2100 0418 4502 0005 1332';
    const m = D.maskContactData(t, false);
    for (const s of ['ana@mail.com', '612 345 678', 'https://x.es', '2100 0418']) expect(m).not.toContain(s);
    expect(D.maskContactData(t, true)).toBe(t);
  });
});
