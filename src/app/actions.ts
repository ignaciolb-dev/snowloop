'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getApp, newSession, resetApp } from '@/server/store';
import { currentUser, requireUser } from '@/server/session';
import type { Category, Condition } from '@/domain';

const s = (f: FormData, k: string) => String(f.get(k) ?? '');
const n = (f: FormData, k: string) => Number(f.get(k) ?? 0);
const cents = (f: FormData, k: string) => Math.round(Number(String(f.get(k) ?? '0').replace(',', '.')) * 100);
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Error');
// Ejecuta la acción; si falla, vuelve a la página con el mensaje (E-xx) en vez de romper.
async function guard(back: string, fn: () => string | void): Promise<never> {
  let to = back;
  try { const r = fn(); if (typeof r === 'string') to = r; } catch (e) { to = back + (back.includes('?') ? '&' : '?') + 'error=' + encodeURIComponent(msg(e)); }
  redirect(to);
}

export async function signup(f: FormData) {
  await guard('/registro', () => {
    const app = getApp();
    const u = app.signup({ name: s(f, 'name'), surname: s(f, 'surname'), email: s(f, 'email'), password: s(f, 'password'), over18: f.get('over18') === 'on', terms: f.get('terms') === 'on', marketing: f.get('marketing') === 'on' });
    return '/entrar?ok=' + encodeURIComponent('Cuenta creada. Ya puedes entrar.' + (u ? '' : ''));
  });
}
export async function login(f: FormData) {
  const next = s(f, 'next') || '/';
  let target = next;
  try { const app = getApp(); const u = app.login(s(f, 'email'), s(f, 'password')); const t = newSession(app, u.id); (await cookies()).set('sl_session', t, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 14 }); app.db.sessions[t] = u.id; }
  catch (e) { target = '/entrar?error=' + encodeURIComponent(msg(e)); }
  redirect(target.startsWith('/') && !target.startsWith('//') ? target : '/');
}
export async function logout() { const c = await cookies(); const t = c.get('sl_session')?.value; if (t) delete getApp().db.sessions[t]; c.delete('sl_session'); redirect('/'); }

export async function verifyPayout() { const u = await requireUser('/perfil'); getApp().verifyPayout(u.id); redirect('/perfil?ok=' + encodeURIComponent('Cuenta de cobro verificada (simulada).')); }

export async function createListing(f: FormData) {
  const u = await requireUser('/publicar');
  await guard('/publicar', () => {
    const l = getApp().createListing(u.id, {
      title: s(f, 'title'), description: s(f, 'description'), category: s(f, 'category') as Category, brand: s(f, 'brand'), zone: s(f, 'zone'),
      perDayCents: cents(f, 'price'), depositCents: cents(f, 'deposit'), newPriceCents: cents(f, 'newPrice'), seasons: n(f, 'seasons'), condition: s(f, 'condition') as Condition,
      photos: n(f, 'photos'), defects: s(f, 'defects'), truthful: f.get('truthful') === 'on', ownsGear: f.get('own') === 'on', hasInvoice: f.get('invoice') === 'on',
    });
    return '/anuncio/' + l.id;
  });
}
export async function requestBooking(f: FormData) {
  const id = s(f, 'listing'); const u = await requireUser('/anuncio/' + id);
  await guard('/anuncio/' + id + '?start=' + s(f, 'start') + '&end=' + s(f, 'end'), () => {
    if (f.get('fitting') !== 'on' && f.get('needsFitting') === '1') throw new Error('E-21: Completa los datos para el ajuste de fijaciones');
    const b = getApp().request(u.id, { listingIds: [id], start: s(f, 'start'), end: s(f, 'end'), time: s(f, 'time'), message: s(f, 'message') });
    return '/reservas/' + b.id + '?ok=' + encodeURIComponent('Solicitud enviada. Aún no se ha cobrado nada.');
  });
}
type Op = 'accept' | 'reject' | 'pay' | 'deposit' | 'deliver' | 'return' | 'receive' | 'close' | 'cancel' | 'incident' | 'invoice' | 'noinvoice' | 'review' | 'message';
export async function bookingAction(f: FormData) {
  const id = s(f, 'id'); const op = s(f, 'op') as Op; const u = await requireUser('/reservas/' + id);
  await guard('/reservas/' + id, () => {
    const app = getApp(); const card = s(f, 'card') || 'tok_ok';
    const need = (k: string) => { if (f.get(k) !== 'on') throw new Error('E-04: Debes aceptar este punto para continuar'); };
    switch (op) {
      case 'accept': app.accept(u.id, id); break;
      case 'reject': app.reject(u.id, id); break;
      case 'pay': need('terms'); app.payBooking(u.id, id, card); break;
      case 'deposit': app.confirmDeposit(u.id, id, card); break;
      case 'deliver': app.deliver(u.id, id, n(f, 'photos')); break;
      case 'return': app.returnItem(u.id, id, n(f, 'photos')); break;
      case 'receive': app.receive(u.id, id); break;
      case 'close': app.close(id); break;
      case 'cancel': app.cancel(u.id, id); break;
      case 'incident': app.openIncident(u.id, id, s(f, 'type') || 'daño'); break;
      case 'invoice': app.resolveIncident(app.booking(id), cents(f, 'amount')); break;
      case 'noinvoice': app.resolveIncident(app.booking(id), null); break;
      case 'review': app.review(u.id, id, n(f, 'stars'), s(f, 'text')); break;
      case 'message': app.sendMessage(u.id, id, s(f, 'text')); break;
    }
  });
}
// Herramientas de demostración (solo en desarrollo).
export async function devAdvance(f: FormData) { if (process.env.NODE_ENV === 'production') redirect('/'); getApp().advance(n(f, 'hours')); getApp().sweep(); redirect('/dev'); }
export async function devReset() { if (process.env.NODE_ENV === 'production') redirect('/'); resetApp(); (await cookies()).delete('sl_session'); redirect('/dev'); }
export async function devSweep() { getApp().sweep(); redirect('/dev'); }
export async function whoami() { return currentUser(); }

export async function toggleFavorite(f: FormData) { const id = s(f, 'id'); const u = await requireUser('/anuncio/' + id); getApp().toggleFavorite(u.id, id); redirect(s(f, 'back') || '/anuncio/' + id); }
