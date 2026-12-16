import Link from 'next/link';
import { requireUser } from '@/server/session';
import { getApp } from '@/server/store';
import { fmtDT } from '../ui';
export default async function Page() {
  const u = await requireUser('/avisos'); const app = getApp();
  const items = app.bookingsOf(u.id).flatMap((b) => b.history.map((h) => ({ ...h, b }))).sort((x, y) => y.at.localeCompare(x.at)).slice(0, 50);
  return (<div className="wrap narrow"><h1>Avisos</h1>
    {items.length === 0 ? <div className="card">No tienes avisos.</div> : items.map((i, k) => (
      <Link key={k} href={'/reservas/' + i.b.id} className="card" style={{ display: 'block', marginBottom: 8, textDecoration: 'none', color: 'inherit' }}>
        <span className="muted">{fmtDT(i.at)} · {app.listing(i.b.listingIds[0]).title}</span><p style={{ margin: '4px 0 0' }}>{i.text}</p></Link>))}</div>);
}
