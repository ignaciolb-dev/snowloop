import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import * as D from '@/domain';
import type { Booking, Db, Listing, PaymentRecord, User } from './types';
import { FakeGateway, type PaymentGateway, type CardToken } from './payments';

export const emptyDb = (): Db => ({ users: [], listings: [], bookings: [], reviews: [], messages: [], payments: [], clockOffsetMs: 0, seq: 1, sessions: {}, favorites: {} });
const hashPw = (p: string) => { const s = randomBytes(16).toString('hex'); return s + ':' + scryptSync(p, s, 32).toString('hex'); };
const checkPw = (p: string, h: string) => { const [s, k] = h.split(':'); return timingSafeEqual(scryptSync(p, s, 32), Buffer.from(k, 'hex')); };

export class Snowloop {
  constructor(public db: Db = emptyDb(), private gw: PaymentGateway = new FakeGateway(), private realNow: () => Date = () => new Date(), private save: () => void = () => {}) {}
  now(): Date { return new Date(this.realNow().getTime() + this.db.clockOffsetMs); }
  advance(hours: number) { this.db.clockOffsetMs += hours * D.HOUR; this.save(); }
  private id(p: string) { return p + this.db.seq++; }
  private iso() { return this.now().toISOString(); }
  private log(b: Booking, text: string) { b.history.push({ at: this.iso(), text }); }
  private pay(b: Booking, kind: PaymentRecord['kind'], op: PaymentRecord['op'], amountCents: number, key: string) {
    if (this.db.payments.some((p) => p.key === key + ':' + op)) return;
    this.db.payments.push({ id: this.id('pay'), bookingId: b.id, kind, op, amountCents, at: this.iso(), key: key + ':' + op });
  }

  // ---- Cuenta ----
  signup(i: { name: string; surname: string; email: string; password: string; over18: boolean; terms: boolean; marketing?: boolean }): User {
    D.validateSignup(i);
    if (this.db.users.some((u) => u.email.toLowerCase() === i.email.toLowerCase())) throw new Error('E-03: Ya existe una cuenta con ese correo');
    const u: User = { id: this.id('u'), name: i.name, surname: i.surname, email: i.email, pass: hashPw(i.password), verified: true, payoutVerified: false, createdAt: this.iso(), cancellations: 0, marketingOptIn: !!i.marketing };
    this.db.users.push(u); this.save(); return u;
  }
  login(email: string, password: string): User {
    const u = this.db.users.find((x) => x.email.toLowerCase() === email.toLowerCase());
    if (!u || !checkPw(password, u.pass)) throw new Error('E-06: Correo o contraseña incorrectos');
    return u;
  }
  verifyPayout(userId: string) { this.user(userId).payoutVerified = true; this.save(); }
  user(id: string): User { const u = this.db.users.find((x) => x.id === id); if (!u) throw new Error('Usuario no encontrado'); return u; }

  // ---- Anuncios ----
  createListing(ownerId: string, i: Omit<Listing, 'id' | 'ownerId' | 'active' | 'blocked' | 'rating' | 'rentals' | 'prepDays'> & { truthful: boolean; ownsGear: boolean; hasInvoice?: boolean }): Listing {
    D.validateListing({ title: i.title, description: i.description, photos: i.photos, perDayCents: i.perDayCents, truthfulDeclaration: i.truthful, ownsGear: i.ownsGear });
    const max = D.maxDeposit({ category: i.category, newPriceCents: i.newPriceCents, seasons: i.seasons, condition: i.condition, hasInvoice: i.hasInvoice });
    D.validateDeposit(i.depositCents, max);
    const l: Listing = { id: this.id('l'), ownerId, title: i.title, description: i.description, category: i.category, brand: i.brand, zone: i.zone, perDayCents: i.perDayCents, depositCents: i.depositCents, newPriceCents: i.newPriceCents, seasons: i.seasons, condition: i.condition, photos: i.photos, active: true, blocked: [], prepDays: 0, rating: 0, rentals: 0, defects: i.defects };
    this.db.listings.push(l); this.save(); return l;
  }
  listing(id: string): Listing { const l = this.db.listings.find((x) => x.id === id); if (!l) throw new Error('Anuncio no encontrado'); return l; }
  private ranges(listingId: string) {
    return this.db.bookings.filter((b) => b.listingIds.includes(listingId)).map((b) => ({ start: b.start, end: b.end, status: b.status }));
  }
  calendar(listingId: string) { const l = this.listing(listingId); return D.dayStates(l.blocked, this.ranges(listingId), l.prepDays); }
  search(f: { zone?: string; category?: string; start?: string; end?: string }): Listing[] {
    const today = this.now().toISOString().slice(0, 10);
    return this.db.listings.filter((l) => l.active)
      .filter((l) => !f.zone || l.zone.toLowerCase().includes(f.zone.toLowerCase()))
      .filter((l) => !f.category || l.category === f.category)
      .filter((l) => !f.start || !f.end || D.isFree(l.blocked, this.ranges(l.id), f.start, f.end, l.prepDays, today))
      .sort((a, b) => b.rating - a.rating);
  }

  // ---- Reserva ----
  booking(id: string): Booking { const b = this.db.bookings.find((x) => x.id === id); if (!b) throw new Error('Reserva no encontrada'); return b; }
  request(renterId: string, i: { listingIds: string[]; start: string; end: string; time: string; message?: string; fittingConsent?: boolean }): Booking {
    const now = this.now(); const renter = this.user(renterId);
    if (!renter.verified) throw new D.DomainError('E-33');
    const ls = i.listingIds.map((id) => this.listing(id));
    if (new Set(ls.map((l) => l.ownerId)).size !== 1) throw new Error('E-25: el material de una reserva debe ser de un mismo propietario');
    if (ls[0].ownerId === renterId) throw new D.DomainError('E-25');
    if (ls.some((l) => !l.active)) throw new D.DomainError('E-14');
    const deliveryAt = D.deliveryInstant(i.start, i.time);
    D.assertRequestWindow(deliveryAt, now);
    const today = now.toISOString().slice(0, 10);
    if (ls.some((l) => !D.isFree(l.blocked, this.ranges(l.id), i.start, i.end, l.prepDays, today))) throw new D.DomainError('E-13');
    const q = D.quote(i.start, i.end, ls.reduce((a, l) => a + l.perDayCents, 0));
    const lm = D.isLastMinute(deliveryAt, now);
    const b: Booking = {
      id: this.id('b'), renterId, ownerId: ls[0].ownerId, listingIds: ls.map((l) => l.id), start: i.start, end: i.end, deliveryAt: deliveryAt.toISOString(),
      status: 'REQUESTED', quote: q, depositCents: D.sumDeposits(ls.map((l) => l.depositCents)), depositMode: D.depositMode(q.days), lastMinute: lm,
      requestedAt: now.toISOString(), requestExpiresAt: D.requestExpiry(deliveryAt, now).toISOString(), depositState: 'PENDIENTE',
      dueAt: new Date(D.dayNumber(i.end) * 86400_000 + 20 * D.HOUR).toISOString(), lateFeeCents: 0, refundCents: 0, ownerPayoutCents: 0, message: i.message ?? '', history: [],
    };
    this.log(b, 'Solicitud enviada'); this.db.bookings.push(b); this.save(); return b;
  }
  accept(ownerId: string, id: string): Booking {
    const b = this.booking(id); this.sweep();
    if (b.ownerId !== ownerId) throw new D.DomainError('E-33');
    if (b.status === 'EXPIRED') throw new D.DomainError('E-22');
    if (!this.user(ownerId).payoutVerified) throw new D.DomainError('E-10');
    const now = this.now();
    // Las fechas pueden haberse retenido o confirmado para otra solicitud entre tanto.
    const clash = this.db.bookings.some((o) => o.id !== b.id && ['AWAITING_PAYMENT', 'CONFIRMED', 'ACTIVE', 'UNDER_REVIEW'].includes(o.status) && o.listingIds.some((x) => b.listingIds.includes(x)) && D.overlaps(o, b));
    if (clash) throw new D.DomainError('E-13');
    b.status = D.transition(b.status, 'ACCEPT'); b.acceptedAt = now.toISOString();
    b.paymentExpiresAt = D.paymentExpiry(new Date(b.deliveryAt), now, new Date(b.requestedAt)).toISOString();
    this.log(b, 'Aceptada por el propietario; fechas retenidas');
    for (const o of this.db.bookings) if (o.id !== b.id && o.status === 'REQUESTED' && o.listingIds.some((x) => b.listingIds.includes(x)) && D.overlaps(o, b)) { o.status = D.transition(o.status, 'REJECT'); this.log(o, 'Rechazada: las fechas se asignaron a otra solicitud'); }
    this.save(); return b;
  }
  reject(ownerId: string, id: string): Booking {
    const b = this.booking(id); if (b.ownerId !== ownerId) throw new D.DomainError('E-33');
    b.status = D.transition(b.status, 'REJECT'); this.log(b, 'Rechazada por el propietario'); this.save(); return b;
  }
  // Pago del alquiler. En última hora la fianza se confirma a la vez.
  payBooking(renterId: string, id: string, card: CardToken): Booking {
    const b = this.booking(id); if (b.renterId !== renterId) throw new D.DomainError('E-33');
    this.sweep();
    if (b.status === 'CONFIRMED') return b; // idempotente: sin cargos dobles
    if (b.status !== 'AWAITING_PAYMENT') throw new D.DomainError(b.status === 'EXPIRED' ? 'E-22' : 'E-25');
    const now = this.now();
    if (now > new Date(b.paymentExpiresAt!)) { b.status = D.transition(b.status, 'EXPIRE'); this.log(b, 'Plazo de pago vencido'); this.save(); throw new D.DomainError('E-22'); }
    const r = this.gw.charge({ amountCents: b.quote.totalCents, card, key: 'pay:' + b.id });
    if (!r.ok) throw new Error('E-23: Pago rechazado. Prueba otra tarjeta');
    b.paymentId = r.ref; this.pay(b, 'RENTAL', 'CHARGE', b.quote.totalCents, 'rent:' + b.id);
    if (b.lastMinute) {
      const d = this.takeDeposit(b, card);
      if (!d) { // la fianza falla: se devuelve el pago y no se confirma
        this.gw.refund(r.ref, b.quote.totalCents); this.pay(b, 'RENTAL', 'REFUND', b.quote.totalCents, 'rent:' + b.id);
        b.status = D.transition(b.status, 'CANCEL'); b.refundCents = b.quote.totalCents; this.log(b, 'Fianza no confirmada; pago devuelto'); this.save();
        throw new D.DomainError('E-26');
      }
    }
    b.status = D.transition(b.status, 'PAY'); this.log(b, 'Pago confirmado; reserva confirmada'); this.save(); return b;
  }
  private takeDeposit(b: Booking, card: CardToken): boolean {
    if (b.depositCents === 0) { b.depositState = 'RETENIDA'; return true; }
    const r = b.depositMode === 'HOLD' ? this.gw.authorize({ amountCents: b.depositCents, card, key: 'dep:' + b.id }) : this.gw.charge({ amountCents: b.depositCents, card, key: 'dep:' + b.id });
    if (!r.ok) { b.depositState = 'FALLIDA'; return false; }
    b.depositRef = r.ref; b.depositState = b.depositMode === 'HOLD' ? 'RETENIDA' : 'COBRADA';
    this.pay(b, 'DEPOSIT', b.depositMode === 'HOLD' ? 'HOLD' : 'CHARGE', b.depositCents, 'dep:' + b.id); this.log(b, 'Fianza ' + b.depositState.toLowerCase()); return true;
  }
  // RF-32: disponible desde 24 h antes de la entrega.
  confirmDeposit(renterId: string, id: string, card: CardToken): Booking {
    const b = this.booking(id); if (b.renterId !== renterId) throw new D.DomainError('E-33');
    if (b.status !== 'CONFIRMED') throw new D.DomainError('E-25');
    if (b.depositState === 'RETENIDA' || b.depositState === 'COBRADA') return b;
    if (!this.takeDeposit(b, card)) { this.save(); throw new D.DomainError('E-26'); }
    this.save(); return b;
  }
  // Entrega: sin fianza correcta no se entrega el material.
  deliver(ownerId: string, id: string, photosPerItem = 2): Booking {
    const b = this.booking(id); if (b.ownerId !== ownerId) throw new D.DomainError('E-33');
    if (b.status !== 'CONFIRMED') throw new D.DomainError('E-25');
    if (b.depositState !== 'RETENIDA' && b.depositState !== 'COBRADA') throw new D.DomainError('E-29');
    if (photosPerItem < 2) throw new Error('E-28: Faltan fotos obligatorias');
    b.status = D.transition(b.status, 'DELIVER'); b.deliveredAt = this.iso(); this.log(b, 'Entrega confirmada'); this.save(); return b;
  }
  returnItem(renterId: string, id: string, photos = 2): Booking {
    const b = this.booking(id); if (b.renterId !== renterId) throw new D.DomainError('E-33');
    if (photos < 2) throw new Error('E-28: Faltan fotos obligatorias');
    b.status = D.transition(b.status, 'RETURN'); b.returnedAt = this.iso();
    const late = D.lateness(new Date(b.dueAt), this.now(), b.quote.perDayCents);
    if (late.lateFeeCents > 0) this.chargeLate(b, late.lateFeeCents);
    this.log(b, 'Devolución confirmada'); this.save(); return b;
  }
  private chargeLate(b: Booking, cents: number) {
    const extra = cents - b.lateFeeCents; if (extra <= 0) return;
    this.gw.charge({ amountCents: extra, card: 'tok_ok', key: 'late:' + b.id + ':' + cents });
    b.lateFeeCents = cents; this.pay(b, 'LATE_FEE', 'CHARGE', extra, 'late:' + b.id + ':' + cents); this.log(b, `Retraso: ${D.eur(extra)} cobrados en la tarjeta guardada`);
  }
  receive(ownerId: string, id: string): Booking {
    const b = this.booking(id); if (b.ownerId !== ownerId) throw new D.DomainError('E-33');
    if (b.status !== 'UNDER_REVIEW' || b.receivedAt) throw new D.DomainError('E-25');
    const now = this.now(); b.receivedAt = now.toISOString(); b.claimDeadline = D.claimDeadline(now).toISOString();
    this.log(b, 'Recepción confirmada; empiezan las 48 h de reclamación'); this.save(); return b;
  }
  openIncident(userId: string, id: string, type: string): Booking {
    const b = this.booking(id); if (![b.ownerId, b.renterId].includes(userId)) throw new D.DomainError('E-33');
    if (b.incident) return b;
    if (b.status === 'UNDER_REVIEW' && b.claimDeadline && this.now() > new Date(b.claimDeadline)) throw new Error('E-30: El plazo para esta incidencia ha terminado');
    if (!['ACTIVE', 'UNDER_REVIEW'].includes(b.status)) throw new D.DomainError('E-25');
    b.incident = { openedAt: this.iso(), type, invoiceCents: null };
    if (b.depositState === 'RETENIDA' || b.depositState === 'COBRADA') { // se captura la fianza completa antes de que venza la retención
      if (b.depositRef) this.gw.capture(b.depositRef, b.depositCents);
      if (b.depositState === 'RETENIDA') this.pay(b, 'DEPOSIT', 'CAPTURE', b.depositCents, 'dep:' + b.id);
      b.depositState = 'CAPTURADA'; this.log(b, 'Incidencia abierta; fianza capturada');
    } else this.log(b, 'Incidencia abierta');
    this.save(); return b;
  }
  resolveIncident(b: Booking, invoiceCents: number | null) {
    const s = D.settleDeposit(b.depositCents, invoiceCents, new Date(b.incident!.openedAt), this.now());
    if (s.pending) return s;
    if (s.refundCents > 0) { this.pay(b, 'DEPOSIT', 'REFUND', s.refundCents, 'depr:' + b.id); }
    b.depositState = s.refundCents > 0 ? 'REEMBOLSADA' : 'CAPTURADA';
    b.ownerPayoutCents += s.toOwnerCents; b.incident!.invoiceCents = invoiceCents; this.log(b, `Fianza: ${D.eur(s.toOwnerCents)} al propietario, ${D.eur(s.refundCents)} devueltos`);
    b.status = D.transition(b.status, 'CLOSE'); this.save(); return s;
  }
  // Cierre automático: vence la reclamación sin incidencia → fianza liberada y liquidación.
  close(id: string): Booking {
    const b = this.booking(id);
    if (b.status !== 'UNDER_REVIEW' || b.incident || !b.claimDeadline || this.now() < new Date(b.claimDeadline)) throw new D.DomainError('E-25');
    if (b.depositState === 'RETENIDA') { if (b.depositRef) this.gw.release(b.depositRef); this.pay(b, 'DEPOSIT', 'RELEASE', b.depositCents, 'dep:' + b.id); b.depositState = 'LIBERADA'; }
    else if (b.depositState === 'COBRADA') { if (b.depositRef) this.gw.refund(b.depositRef, b.depositCents); this.pay(b, 'DEPOSIT', 'REFUND', b.depositCents, 'depr:' + b.id); b.depositState = 'REEMBOLSADA'; }
    b.ownerPayoutCents += b.quote.rentalCents + b.lateFeeCents; this.pay(b, 'RENTAL', 'PAYOUT', b.ownerPayoutCents, 'out:' + b.id);
    b.status = D.transition(b.status, 'CLOSE'); this.log(b, 'Reserva finalizada y liquidada');
    for (const lid of b.listingIds) this.listing(lid).rentals++;
    this.save(); return b;
  }
  cancel(userId: string, id: string, cause?: D.CancelCause): Booking {
    const b = this.booking(id); const isRenter = userId === b.renterId; if (!isRenter && userId !== b.ownerId) throw new D.DomainError('E-33');
    const wasPaid = b.status === 'CONFIRMED';
    b.status = D.transition(b.status, 'CANCEL');
    if (wasPaid) {
      const c = cause ?? (isRenter ? 'RENTER_CANCELS' : 'OWNER_CANCELS');
      const s = D.settleCancellation(c, b.quote.rentalCents, b.quote.feeCents, new Date(b.deliveryAt), this.now());
      b.refundCents = s.refundCents; b.ownerPayoutCents = s.ownerCents;
      if (s.refundCents) { this.gw.refund(b.paymentId!, s.refundCents); this.pay(b, 'RENTAL', 'REFUND', s.refundCents, 'cancel:' + b.id); }
      if (b.depositState === 'RETENIDA') { if (b.depositRef) this.gw.release(b.depositRef); b.depositState = 'LIBERADA'; }
      if (b.depositState === 'COBRADA') { this.pay(b, 'DEPOSIT', 'REFUND', b.depositCents, 'depr:' + b.id); b.depositState = 'REEMBOLSADA'; }
      this.user(c.startsWith('OWNER') ? b.ownerId : b.renterId).cancellations++;
    }
    this.log(b, 'Reserva cancelada'); this.save(); return b;
  }
  // Tareas programadas: caducidades y retrasos. Se llama en cada petición y puede lanzarlo un cron.
  sweep(): void {
    const now = this.now();
    for (const b of this.db.bookings) {
      if (b.status === 'REQUESTED' && now > new Date(b.requestExpiresAt)) { b.status = D.transition(b.status, 'EXPIRE'); this.log(b, 'Solicitud caducada: el propietario no respondió'); }
      if (b.status === 'AWAITING_PAYMENT' && now > new Date(b.paymentExpiresAt!)) { b.status = D.transition(b.status, 'EXPIRE'); this.log(b, 'Pago no recibido: fechas liberadas'); }
      if (b.status === 'ACTIVE') {
        const late = D.lateness(new Date(b.dueAt), now, b.quote.perDayCents);
        if (late.lateFeeCents > b.lateFeeCents) this.chargeLate(b, late.lateFeeCents);
        if (late.captureDeposit && !b.incident) this.openIncident(b.renterId, b.id, 'retraso');
      }
    }
    this.save();
  }
  // RF-40: valoración solo tras reserva finalizada.
  review(userId: string, id: string, stars: number, text: string) {
    const b = this.booking(id); if (b.status !== 'COMPLETED') throw new Error('E-32: Ya no puedes valorar esta reserva');
    if (![b.ownerId, b.renterId].includes(userId)) throw new D.DomainError('E-33');
    if (this.db.reviews.some((r) => r.bookingId === id && r.fromId === userId)) throw new Error('E-32: Ya no puedes valorar esta reserva');
    if (!(stars >= 1 && stars <= 5)) throw new D.DomainError('E-08');
    this.db.reviews.push({ id: this.id('r'), bookingId: id, fromId: userId, toId: userId === b.ownerId ? b.renterId : b.ownerId, stars, text, at: this.iso() }); this.save();
  }
  // Chat: oculta datos de contacto hasta confirmar.
  sendMessage(userId: string, id: string, text: string) {
    const b = this.booking(id); if (![b.ownerId, b.renterId].includes(userId)) throw new Error('E-27: No puedes enviar mensajes a este usuario');
    if (text.length < 1 || text.length > 1000) throw new D.DomainError('E-08');
    const confirmed = !['REQUESTED', 'AWAITING_PAYMENT', 'REJECTED', 'EXPIRED'].includes(b.status);
    this.db.messages.push({ id: this.id('m'), bookingId: id, fromId: userId, text: D.maskContactData(text, confirmed), at: this.iso() }); this.save();
  }
  toggleFavorite(userId: string, listingId: string) { const f = (this.db.favorites[userId] ??= []); const i = f.indexOf(listingId); if (i >= 0) f.splice(i, 1); else f.push(listingId); this.save(); }
  favoritesOf(userId: string) { return (this.db.favorites[userId] ?? []).map((id) => this.db.listings.find((l) => l.id === id)).filter((l): l is Listing => !!l); }
  bookingsOf(userId: string) { return this.db.bookings.filter((b) => b.renterId === userId || b.ownerId === userId); }
}
