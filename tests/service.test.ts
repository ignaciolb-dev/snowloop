import { describe, it, expect, beforeEach } from 'vitest';
import { Snowloop } from '@/server/service';
import { FakeGateway } from '@/server/payments';

let clock = new Date('2027-01-05T10:00:00Z');
let app: Snowloop;
let owner: string, renter: string, other: string, ski: string;
const mkUser = (n: string) => app.signup({ name: n, surname: 'Test', email: n + '@x.es', password: '1234567890', over18: true, terms: true }).id;
const listing = (o: string, over: Record<string, unknown> = {}) => app.createListing(o, {
  title: 'Esquís all mountain 170 cm', description: 'Esquís en buen estado, con fijaciones.', category: 'esquis', brand: 'X', zone: 'Pradollano',
  perDayCents: 2000, depositCents: 25000, newPriceCents: 50000, seasons: 2, condition: 'bueno', photos: 3, defects: '', truthful: true, ownsGear: true, ...over,
} as never).id;
const ask = (r: string, over: Record<string, unknown> = {}) => app.request(r, { listingIds: [ski], start: '2027-01-15', end: '2027-01-17', time: '10:00', ...over } as never);

beforeEach(() => {
  clock = new Date('2027-01-05T10:00:00Z');
  app = new Snowloop(undefined, new FakeGateway(), () => clock);
  owner = mkUser('owner'); renter = mkUser('renter'); other = mkUser('other'); ski = listing(owner);
  app.verifyPayout(owner);
});
const at = (s: string) => { clock = new Date(s + 'Z'); };

describe('flujo completo sin incidencias', () => {
  it('solicitud → aceptación → pago → fianza → entrega → devolución → cierre', () => {
    const b = ask(renter);
    expect(b.quote.totalCents).toBe(6300); expect(b.depositMode).toBe('HOLD'); expect(b.depositCents).toBe(25000);
    app.accept(owner, b.id); expect(app.calendar(ski).get('2027-01-16')).toBe('RETENIDO');
    app.payBooking(renter, b.id, 'tok_ok'); expect(app.booking(b.id).status).toBe('CONFIRMED'); expect(app.calendar(ski).get('2027-01-16')).toBe('OCUPADO');
    expect(() => app.deliver(owner, b.id)).toThrowError(/E-29/);
    at('2027-01-14T10:00:00'); app.confirmDeposit(renter, b.id, 'tok_ok'); expect(app.booking(b.id).depositState).toBe('RETENIDA');
    at('2027-01-15T10:00:00'); app.deliver(owner, b.id);
    at('2027-01-17T18:00:00'); app.returnItem(renter, b.id); app.receive(owner, b.id);
    expect(() => app.close(b.id)).toThrowError(/E-25/);
    at('2027-01-19T19:00:00'); app.close(b.id);
    const f = app.booking(b.id);
    expect(f.status).toBe('COMPLETED'); expect(f.depositState).toBe('LIBERADA'); expect(f.ownerPayoutCents).toBe(6000);
    app.review(renter, b.id, 5, 'Perfecto'); expect(() => app.review(renter, b.id, 4, '')).toThrowError(/E-32/);
  });
});

describe('solicitudes y disponibilidad', () => {
  it('rechaza menos de 24 h, fechas ocupadas y el propio anuncio', () => {
    at('2027-01-14T10:30:00'); expect(() => ask(renter)).toThrowError(/E-36/);
    at('2027-01-05T10:00:00');
    expect(() => ask(owner)).toThrowError(/E-25/);
    const b = ask(renter); app.accept(owner, b.id);
    expect(() => ask(other, { start: '2027-01-16', end: '2027-01-18' })).toThrowError(/E-13/);
  });
  it('al aceptar una solicitud se rechazan las que se solapan (RN-03)', () => {
    const a = ask(renter), c = ask(other, { start: '2027-01-16', end: '2027-01-18' });
    app.accept(owner, a.id);
    expect(app.booking(c.id).status).toBe('REJECTED');
  });
  it('el propietario sin cuenta de cobro verificada no puede aceptar (E-10)', () => {
    const o2 = mkUser('o2'); const l2 = listing(o2); const b = app.request(renter, { listingIds: [l2], start: '2027-01-15', end: '2027-01-16', time: '10:00' });
    expect(() => app.accept(o2, b.id)).toThrowError(/E-10/);
  });
  it('solo el propietario acepta; un tercero no (E-33)', () => {
    const b = ask(renter); expect(() => app.accept(other, b.id)).toThrowError(/E-33/);
  });
  it('material de varios propietarios exige reservas distintas (RN-09)', () => {
    const l2 = listing(other); expect(() => app.request(renter, { listingIds: [ski, l2], start: '2027-01-15', end: '2027-01-16', time: '10:00' })).toThrowError(/E-25/);
  });
  it('varios artículos del mismo propietario: un solo pago y fianza sumada', () => {
    const casco = listing(owner, { category: 'casco', title: 'Casco adulto talla M', perDayCents: 600, depositCents: 5000, newPriceCents: 10000 });
    const b = app.request(renter, { listingIds: [ski, casco], start: '2027-01-15', end: '2027-01-17', time: '10:00' });
    expect(b.quote.rentalCents).toBe(3 * 2600); expect(b.depositCents).toBe(30000);
  });
  it('el buscador excluye anuncios sin las fechas libres', () => {
    expect(app.search({ start: '2027-01-15', end: '2027-01-17' }).map((l) => l.id)).toContain(ski);
    const b = ask(renter); app.accept(owner, b.id); app.payBooking(renter, b.id, 'tok_ok');
    expect(app.search({ start: '2027-01-16', end: '2027-01-16' }).map((l) => l.id)).not.toContain(ski);
  });
});

describe('caducidades', () => {
  it('sin respuesta del propietario en 24 h, caduca y no se puede aceptar (E-22)', () => {
    const b = ask(renter); at('2027-01-06T10:01:00'); app.sweep();
    expect(app.booking(b.id).status).toBe('EXPIRED'); expect(() => app.accept(owner, b.id)).toThrowError(/E-22/);
  });
  it('sin pago en 24 h las fechas vuelven a estar libres y se rechaza un pago tardío', () => {
    const b = ask(renter); app.accept(owner, b.id); at('2027-01-06T10:01:00');
    expect(() => app.payBooking(renter, b.id, 'tok_ok')).toThrowError(/E-22/);
    expect(app.booking(b.id).status).toBe('EXPIRED'); expect(app.calendar(ski).has('2027-01-16')).toBe(false);
    expect(app.db.payments.filter((p) => p.op === 'CHARGE')).toHaveLength(0);
  });
});

describe('pagos', () => {
  it('pago rechazado: la reserva sigue pendiente y se puede reintentar sin cargo doble', () => {
    const b = ask(renter); app.accept(owner, b.id);
    expect(() => app.payBooking(renter, b.id, 'tok_declined')).toThrowError(/E-23/);
    expect(app.booking(b.id).status).toBe('AWAITING_PAYMENT');
    app.payBooking(renter, b.id, 'tok_ok'); app.payBooking(renter, b.id, 'tok_ok'); app.payBooking(renter, b.id, 'tok_ok');
    expect(app.db.payments.filter((p) => p.kind === 'RENTAL' && p.op === 'CHARGE')).toHaveLength(1);
  });
  it('solo paga quien reserva', () => {
    const b = ask(renter); app.accept(owner, b.id); expect(() => app.payBooking(other, b.id, 'tok_ok')).toThrowError(/E-33/);
  });
  it('alquiler de 4 días o más: la fianza se cobra y se reembolsa al cerrar', () => {
    const b = ask(renter, { end: '2027-01-18' }); expect(b.depositMode).toBe('CHARGE');
    app.accept(owner, b.id); app.payBooking(renter, b.id, 'tok_ok'); at('2027-01-14T10:00:00'); app.confirmDeposit(renter, b.id, 'tok_ok');
    expect(app.booking(b.id).depositState).toBe('COBRADA');
    at('2027-01-15T10:00:00'); app.deliver(owner, b.id); at('2027-01-18T18:00:00'); app.returnItem(renter, b.id); app.receive(owner, b.id);
    at('2027-01-20T19:00:00'); app.close(b.id); expect(app.booking(b.id).depositState).toBe('REEMBOLSADA');
  });
  it('la fianza falla antes de la entrega: no se entrega el material (E-26 / E-29)', () => {
    const b = ask(renter); app.accept(owner, b.id); app.payBooking(renter, b.id, 'tok_ok'); at('2027-01-14T10:00:00');
    expect(() => app.confirmDeposit(renter, b.id, 'tok_hold_fails')).toThrowError(/E-26/);
    expect(() => app.deliver(owner, b.id)).toThrowError(/E-29/);
    app.confirmDeposit(renter, b.id, 'tok_ok'); app.deliver(owner, b.id);
  });
  it('faltan fotos: no se confirma entrega ni devolución (E-28)', () => {
    const b = ask(renter); app.accept(owner, b.id); app.payBooking(renter, b.id, 'tok_ok'); app.confirmDeposit(renter, b.id, 'tok_ok');
    expect(() => app.deliver(owner, b.id, 1)).toThrowError(/E-28/);
  });
});

describe('última hora', () => {
  beforeEach(() => at('2027-01-13T12:00:00'));
  it('pago y fianza a la vez, plazos de 10 h y 4 h, sin cancelación gratuita', () => {
    const b = ask(renter); expect(b.lastMinute).toBe(true);
    expect(new Date(b.requestExpiresAt)).toEqual(new Date('2027-01-13T22:00:00Z'));
    at('2027-01-13T13:00:00'); app.accept(owner, b.id);
    expect(new Date(app.booking(b.id).paymentExpiresAt!)).toEqual(new Date('2027-01-13T17:00:00Z'));
    app.payBooking(renter, b.id, 'tok_ok'); expect(app.booking(b.id).depositState).toBe('RETENIDA');
    app.cancel(renter, b.id); expect(app.booking(b.id).refundCents).toBe(3000);
  });
  it('si la fianza falla, se devuelve el pago y no se confirma', () => {
    const b = ask(renter); app.accept(owner, b.id);
    expect(() => app.payBooking(renter, b.id, 'tok_hold_fails')).toThrowError(/E-26/);
    const f = app.booking(b.id); expect(f.status).toBe('CANCELLED'); expect(f.refundCents).toBe(6300);
  });
});

describe('cancelaciones', () => {
  it('con 72 h o más: reembolso total y fechas libres', () => {
    const b = ask(renter); app.accept(owner, b.id); app.payBooking(renter, b.id, 'tok_ok'); at('2027-01-08T10:00:00');
    app.cancel(renter, b.id); expect(app.booking(b.id).refundCents).toBe(6300); expect(app.calendar(ski).has('2027-01-16')).toBe(false);
  });
  it('el propietario cancela: reembolso íntegro y constancia en su perfil', () => {
    const b = ask(renter); app.accept(owner, b.id); app.payBooking(renter, b.id, 'tok_ok'); at('2027-01-14T10:00:00');
    app.cancel(owner, b.id); expect(app.booking(b.id).refundCents).toBe(6300); expect(app.user(owner).cancellations).toBe(1);
  });
  it('no se puede cancelar una reserva en curso (E-25)', () => {
    const b = ask(renter); app.accept(owner, b.id); app.payBooking(renter, b.id, 'tok_ok'); app.confirmDeposit(renter, b.id, 'tok_ok'); at('2027-01-15T10:00:00'); app.deliver(owner, b.id);
    expect(() => app.cancel(renter, b.id)).toThrowError(/E-25/);
  });
});

describe('retrasos e incidencias', () => {
  const active = () => { const b = ask(renter); app.accept(owner, b.id); app.payBooking(renter, b.id, 'tok_ok'); app.confirmDeposit(renter, b.id, 'tok_ok'); at('2027-01-15T10:00:00'); app.deliver(owner, b.id); return b; };
  it('devolver con un día de retraso cobra ese día a su precio', () => {
    const b = active(); at('2027-01-18T12:00:00'); app.returnItem(renter, b.id);
    expect(app.booking(b.id).lateFeeCents).toBe(2000);
    at('2027-01-18T13:00:00'); app.receive(owner, b.id); at('2027-01-21T00:00:00'); app.close(b.id);
    expect(app.booking(b.id).ownerPayoutCents).toBe(8000);
  });
  it('a las 48 h sin devolver se abre incidencia y se captura la fianza', () => {
    const b = active(); at('2027-01-19T21:00:00'); app.sweep();
    const f = app.booking(b.id); expect(f.incident?.type).toBe('retraso'); expect(f.depositState).toBe('CAPTURADA'); expect(f.lateFeeCents).toBe(2000 * 3);
  });
  it('daño con factura: se descuenta el coste y se devuelve el resto', () => {
    const b = active(); at('2027-01-17T18:00:00'); app.returnItem(renter, b.id); app.receive(owner, b.id);
    app.openIncident(owner, b.id, 'daño'); expect(app.booking(b.id).depositState).toBe('CAPTURADA');
    const s = app.resolveIncident(app.booking(b.id), 8000)!; expect(s).toMatchObject({ toOwnerCents: 8000, refundCents: 17000 });
    expect(app.booking(b.id).status).toBe('COMPLETED');
  });
  it('sin factura en 21 días se devuelve toda la fianza; antes queda pendiente', () => {
    const b = active(); at('2027-01-17T18:00:00'); app.returnItem(renter, b.id); app.receive(owner, b.id); app.openIncident(owner, b.id, 'daño');
    expect(app.resolveIncident(app.booking(b.id), null)).toMatchObject({ pending: true });
    at('2027-02-09T00:00:00'); expect(app.resolveIncident(app.booking(b.id), null)).toMatchObject({ refundCents: 25000, pending: false });
  });
  it('fuera del plazo de 48 h ya no se admite la reclamación (E-30)', () => {
    const b = active(); at('2027-01-17T18:00:00'); app.returnItem(renter, b.id); app.receive(owner, b.id); at('2027-01-20T00:00:00');
    expect(() => app.openIncident(owner, b.id, 'daño')).toThrowError(/E-30/);
  });
});

describe('cuenta, anuncios y chat', () => {
  it('registro: correo único, contraseña con hash y acceso', () => {
    expect(() => mkUser('owner')).toThrowError(/E-03/);
    expect(app.user(owner).pass).not.toContain('1234567890');
    expect(app.login('owner@x.es', '1234567890').id).toBe(owner); expect(() => app.login('owner@x.es', 'mala')).toThrowError(/E-06/);
  });
  it('fianza por encima del máximo y precio nuevo sin factura se rechazan', () => {
    expect(() => listing(owner, { depositCents: 99999 })).toThrowError(/E-17/);
    expect(() => listing(owner, { newPriceCents: 300000 })).toThrowError(/E-18/);
  });
  it('el chat oculta datos de contacto hasta confirmar y no deja entrar a terceros', () => {
    const b = ask(renter); app.sendMessage(renter, b.id, 'Mi correo es ana@mail.com');
    expect(app.db.messages[0].text).not.toContain('ana@mail.com');
    expect(() => app.sendMessage(other, b.id, 'hola')).toThrow();
    app.accept(owner, b.id); app.payBooking(renter, b.id, 'tok_ok'); app.sendMessage(renter, b.id, 'Mi correo es ana@mail.com');
    expect(app.db.messages[1].text).toContain('ana@mail.com');
  });
  it('el dinero cuadra: lo cobrado menos devuelto menos liquidado queda en la gestión', () => {
    const b = ask(renter); app.accept(owner, b.id); app.payBooking(renter, b.id, 'tok_ok'); app.confirmDeposit(renter, b.id, 'tok_ok'); at('2027-01-15T10:00:00'); app.deliver(owner, b.id);
    at('2027-01-17T18:00:00'); app.returnItem(renter, b.id); app.receive(owner, b.id); at('2027-01-20T00:00:00'); app.close(b.id);
    const f = app.booking(b.id); expect(6300 - f.ownerPayoutCents).toBe(f.quote.feeCents);
  });
});
