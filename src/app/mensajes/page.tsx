import Link from 'next/link';
import { requireUser } from '@/server/session';
import { getApp } from '@/server/store';
import { fmtDT } from '../ui';
export default async function Page() {
  const u = await requireUser('/mensajes'); const app = getApp();
  const threads = app.bookingsOf(u.id).map((b) => ({ b, ms: app.db.messages.filter((m) => m.bookingId === b.id) })).filter((t) => t.ms.length > 0)
    .sort((x, y) => y.ms[y.ms.length - 1].at.localeCompare(x.ms[x.ms.length - 1].at));
  return (<div className="wrap narrow"><h1>Mensajes</h1>
    {threads.length === 0 ? <div className="card">No tienes conversaciones. Se abren desde cada reserva.</div> : threads.map(({ b, ms }) => {
      const o = app.user(b.ownerId === u.id ? b.renterId : b.ownerId); const last = ms[ms.length - 1];
      return (<Link key={b.id} href={'/reservas/' + b.id} className="card" style={{ display: 'block', marginBottom: 8, textDecoration: 'none', color: 'inherit' }}>
        <strong>{o.name} {o.surname.charAt(0)}.</strong> <span className="muted">· {app.listing(b.listingIds[0]).title} · {fmtDT(last.at)}</span>
        <p style={{ margin: '4px 0 0' }}>{last.text.slice(0, 90)}</p></Link>);
    })}</div>);
}
