import Link from 'next/link';
import { requireUser } from '@/server/session';
import { getApp } from '@/server/store';
import * as D from '@/domain';
import { STATUS, fmtDate } from '../ui';
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser('/reservas'); const q = await searchParams; const app = getApp();
  const tab = q.tab === 'recibidas' ? 'recibidas' : 'alquilo';
  const list = app.bookingsOf(u.id).filter((b) => (tab === 'alquilo' ? b.renterId === u.id : b.ownerId === u.id)).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  return (
    <div className="wrap"><h1>Reservas</h1>
      <nav aria-label="Tipo de reserva" style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <Link className={'btn ' + (tab === 'alquilo' ? '' : 'sec')} href="/reservas">Alquilo</Link>
        <Link className={'btn ' + (tab === 'recibidas' ? '' : 'sec')} href="/reservas?tab=recibidas">Me alquilan</Link>
      </nav>
      {list.length === 0 ? <div className="card">No hay reservas todavía.</div> : list.map((b) => {
        const l = app.listing(b.listingIds[0]); const other = app.user(tab === 'alquilo' ? b.ownerId : b.renterId);
        return (<Link key={b.id} href={'/reservas/' + b.id} className="lcard" style={{ marginBottom: 12 }}><div className="body" style={{ padding: 16 }}>
          <h3>{l.title}{b.listingIds.length > 1 ? ` +${b.listingIds.length - 1}` : ''}</h3>
          <span className="muted">{other.name} {other.surname.charAt(0)}. · {fmtDate(b.start)} – {fmtDate(b.end)} · {D.eur(b.quote.totalCents)}</span>
          <span><span className="tag">{STATUS[b.status]}</span></span></div></Link>);
      })}
    </div>
  );
}
