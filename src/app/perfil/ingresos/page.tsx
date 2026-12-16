import { requireUser } from '@/server/session';
import { getApp } from '@/server/store';
import * as D from '@/domain';
import { Priv } from '../../priv';
import { fmtDate } from '../../ui';
export default async function Page() {
  const u = await requireUser('/perfil/ingresos'); const app = getApp();
  const bs = app.db.bookings.filter((b) => b.ownerId === u.id && ['COMPLETED', 'CANCELLED', 'UNDER_REVIEW', 'ACTIVE', 'CONFIRMED'].includes(b.status));
  const paid = bs.reduce((a, b) => a + (b.ownerPayoutCents || 0), 0);
  return (<Priv cur="/perfil/ingresos" title="Ingresos">
    <div className="card"><p className="muted" style={{ margin: 0 }}>Cobrado (simulado)</p><p className="price" style={{ margin: 0 }}>{D.eur(paid)}</p><p className="muted">Recibes el 100 % del alquiler. Los gastos de gestión los paga el arrendatario.</p></div>
    <h2>Movimientos</h2>{bs.length === 0 ? <div className="card">Aún no hay movimientos.</div> : <table><tbody><tr><th>Fechas</th><th>Anuncio</th><th>Estado</th><th>Importe</th></tr>
      {bs.map((b) => <tr key={b.id}><td>{fmtDate(b.start)}–{fmtDate(b.end)}</td><td>{app.listing(b.listingIds[0]).title}</td><td>{b.status === 'COMPLETED' || b.status === 'CANCELLED' ? 'Liquidado' : 'Pendiente'}</td><td>{D.eur(b.ownerPayoutCents || b.quote.rentalCents)}</td></tr>)}</tbody></table>}
  </Priv>);
}
