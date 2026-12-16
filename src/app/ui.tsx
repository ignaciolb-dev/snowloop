import Link from 'next/link';
import * as D from '@/domain';
import type { Listing } from '@/server/types';
const ICON: Record<string, string> = {
  esquis: 'M5 3l11 16c1 1.5 3 1.5 4 0M9 3l11 14', snowboard: 'M8 2h8v20H8zM10.5 8h3M10.5 16h3', botas: 'M7 3h7v9l5 3v4H7zM7 8h4M7 22h12',
  casco: 'M3 15a9 9 0 0118 0v2H3zM12 6v5', protecciones: 'M12 3l8 3v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z', ropa: 'M8 3L3 7l2 5 2-1v10h10V11l2 1 2-5-5-4c-1 3-7 3-8 0z',
  gafas: 'M3 14a4 4 0 108 0 4 4 0 10-8 0M13 14a4 4 0 108 0 4 4 0 10-8 0M11 13h2', bastones: 'M6 3v18M18 3v18M4 8h4M16 8h4', accesorios: 'M5 12h14M12 5v14',
};
export const Icon = ({ c, size = 56 }: { c: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICON[c] ?? ICON.accesorios} /></svg>
);
export const CATEGORIES: [string, string][] = [['esquis', 'Esquís'], ['snowboard', 'Snowboard'], ['botas', 'Botas'], ['casco', 'Cascos'], ['protecciones', 'Protecciones'], ['ropa', 'Ropa'], ['gafas', 'Gafas'], ['bastones', 'Bastones'], ['accesorios', 'Accesorios']];
export function ListingCard({ l, start, end }: { l: Listing; start?: string; end?: string }) {
  const q = start && end ? D.quote(start, end, l.perDayCents) : null;
  return (
    <Link href={`/anuncio/${l.id}${start && end ? `?start=${start}&end=${end}` : ''}`} className="lcard">
      <div className="pic"><Icon c={l.category} /></div>
      <div className="body">
        <h3>{l.title}</h3>
        <span className="muted">{l.zone}{l.rating ? ` · ★ ${l.rating.toLocaleString('es-ES')}` : ' · Sin valoraciones aún'}</span>
        {q ? <span className="price">{D.eur(q.totalCents)} <span className="muted">por {q.days} {q.days === 1 ? 'día' : 'días'}, gestión incluida</span></span>
          : <span className="price">{D.eur(l.perDayCents)} <span className="muted">/ día + gestión (2 %, mín. 3 €)</span></span>}
        <span className="muted">Fianza {D.eur(l.depositCents)}</span>
      </div>
    </Link>
  );
}
export const Err = ({ e, ok }: { e?: string; ok?: string }) => <>{e && <div className="alert err" role="alert">{e}</div>}{ok && <div className="alert ok" role="status">{ok}</div>}</>;
export const STATUS: Record<string, string> = { REQUESTED: 'Solicitada', AWAITING_PAYMENT: 'Pendiente de pago', CONFIRMED: 'Confirmada', ACTIVE: 'En curso', UNDER_REVIEW: 'En revisión', COMPLETED: 'Finalizada', REJECTED: 'Rechazada', EXPIRED: 'Caducada', CANCELLED: 'Cancelada' };
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const fmtDT = (iso: string) => new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
export const addDaysISO = (iso: string, k: number) => D.addDays(iso, k);
