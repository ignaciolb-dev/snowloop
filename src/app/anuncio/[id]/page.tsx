import Link from 'next/link';
import { notFound } from 'next/navigation';
import * as D from '@/domain';
import { getApp } from '@/server/store';
import { currentUser } from '@/server/session';
import { requestBooking, toggleFavorite } from '../../actions';
import { Err, Icon, fmtDate } from '../../ui';

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params; const q = await searchParams; const app = getApp(); const u = await currentUser();
  const l = app.db.listings.find((x) => x.id === id); if (!l) notFound();
  const owner = app.user(l.ownerId); const today = app.now().toISOString().slice(0, 10);
  const valid = q.start && q.end && q.start <= q.end;
  const qt = valid ? D.quote(q.start!, q.end!, l.perDayCents) : null;
  const cal = app.calendar(l.id);
  const first = new Date(today + 'T00:00:00Z'); const y = first.getUTCFullYear(), m = first.getUTCMonth();
  const monthDays = new Date(Date.UTC(y, m + 2, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
  const isFav = !!u && (app.db.favorites[u.id] ?? []).includes(l.id);
  const needsFit = l.category === 'esquis';
  const mine = u?.id === l.ownerId;
  const nCancel = owner.cancellations;
  return (
    <div className="wrap">
      <Link href="/">‹ Volver</Link>
      <div className="split" style={{ marginTop: 12 }}>
        <div className="main">
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}><div className="pic" style={{ height: 220 }}><Icon c={l.category} size={96} /></div></div>
          <h1 style={{ marginTop: 16 }}>{l.title}</h1>
          <p className="muted">{l.zone} · {l.brand} · estado {l.condition.replace('_', ' ')} · {l.seasons} {l.seasons === 1 ? 'temporada' : 'temporadas'}</p>
          <p>{l.description}</p>
          {l.defects && <p><strong>Defectos declarados:</strong> {l.defects}</p>}
          <div className="card"><h3>{owner.name} {owner.surname.charAt(0)}. (particular)</h3>
            <p className="muted" style={{ margin: '4px 0 0' }}>{l.rating ? `★ ${l.rating}` : 'Sin valoraciones aún'} · {l.rentals} alquileres · {nCancel} cancelaciones</p></div>
          <h2>Zona aproximada</h2><div className="card muted">La dirección exacta se muestra tras confirmar la reserva.</div>
          {needsFit && <div className="alert warn">Las fijaciones debe ajustarlas un taller cualificado antes del primer uso, a cargo de quien alquila. Snowloop no certifica el estado técnico del material.</div>}
          <h2>Disponibilidad</h2>
          <div className="cal" role="group" aria-label="Disponibilidad de este mes y el siguiente">
            {'LMXJVSD'.split('').map((d, i) => <span key={i} className="muted">{d}</span>)}
            {Array.from({ length: offset }).map((_, i) => <span key={'o' + i} />)}
            {Array.from({ length: monthDays }).map((_, i) => { const d = new Date(Date.UTC(y, m, i + 1)).toISOString().slice(0, 10); const st = cal.get(d); return <span key={d} className={'d ' + (st ?? '')} title={st ?? 'Libre'}>{i + 1}{st ? <span className="muted" style={{ display: 'block', fontSize: 10, color: 'inherit' }}>{st === 'OCUPADO' ? 'Ocup.' : st === 'RETENIDO' ? 'Ret.' : 'Bloq.'}</span> : null}</span>; })}
          </div>
          <p className="muted">Libre · Retenido (esperando pago) · Ocupado · Bloqueado. Cada estado lleva texto, no solo color.</p>
        </div>
        <aside className="card">
          <form action={requestBooking}>
            <input type="hidden" name="listing" value={l.id} />
            <input type="hidden" name="needsFitting" value={needsFit ? '1' : '0'} />
            <Err e={q.error} />
            <div className="row">
              <label className="f">Desde<input type="date" name="start" min={today} defaultValue={q.start} required /></label>
              <label className="f">Hasta<input type="date" name="end" min={today} defaultValue={q.end} required /></label>
            </div>
            <label className="f">Hora de entrega<select name="time" defaultValue="10:00">{['09:00', '10:00', '11:00', '12:00', '16:00', '18:00'].map((t) => <option key={t}>{t}</option>)}</select></label>
            {qt ? <div className="card" style={{ background: 'var(--ice)', marginBottom: 12 }}>
              <div className="sum"><span>{qt.days} {qt.days === 1 ? 'día' : 'días'} × {D.eur(l.perDayCents)}</span><span>{D.eur(qt.rentalCents)}</span></div>
              <div className="sum"><span>Gastos de gestión (2 %, mín. 3 €)</span><span>{D.eur(qt.feeCents)}</span></div>
              <div className="sum t"><span>Total a pagar</span><span>{D.eur(qt.totalCents)}</span></div>
              <div className="sum"><span>Fianza ({D.depositMode(qt.days) === 'HOLD' ? 'se retiene, no se cobra' : 'se cobra y se reembolsa al cerrar'})</span><span>{D.eur(l.depositCents)}</span></div>
            </div> : <p className="muted">{D.eur(l.perDayCents)} / día + gastos de gestión (2 %, mínimo 3 €). Elige fechas para ver el total.</p>}
            <label className="f">Mensaje al propietario (opcional)<textarea name="message" /></label>
            {needsFit && <label className="c"><input type="checkbox" name="fitting" />Entiendo que debo ajustar las fijaciones en un taller antes del primer uso</label>}
            <p className="muted">Cancelación gratuita hasta 72 h antes de la entrega. Aún no se cobra nada: el propietario debe aceptar primero. Mínimo 24 h de antelación.</p>
            {mine ? <p className="alert">Este es tu anuncio.</p> : u ? <button className="btn block" type="submit">Enviar solicitud</button> : <Link className="btn block" href={'/entrar?next=' + encodeURIComponent('/anuncio/' + l.id)}>Entra para solicitar</Link>}
          </form>
          {u && !mine && <form action={toggleFavorite} style={{ marginTop: 8 }}><input type="hidden" name="id" value={l.id} /><button className="btn sec block" type="submit" aria-pressed={isFav}>{isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}</button></form>}
        </aside>
      </div>
    </div>
  );
}
