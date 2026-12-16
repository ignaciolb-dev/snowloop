import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import * as D from '@/domain';
import { getApp } from '@/server/store';
import { requireUser } from '@/server/session';
import { bookingAction } from '../../actions';
import { Err, STATUS, fmtDT, fmtDate } from '../../ui';

const Op = ({ id, op, label, kind = '', children }: { id: string; op: string; label: string; kind?: string; children?: React.ReactNode }) => (
  <form action={bookingAction} style={{ marginTop: 8 }}><input type="hidden" name="id" value={id} /><input type="hidden" name="op" value={op} />{children}
    <button className={'btn block ' + kind} type="submit">{label}</button></form>
);
const Card = () => (<label className="f">Tarjeta (prueba, no se mueve dinero)<select name="card"><option value="tok_ok">Tarjeta válida</option><option value="tok_declined">Tarjeta rechazada</option><option value="tok_hold_fails">Tarjeta sin saldo para retener la fianza</option></select></label>);

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params; const q = await searchParams; const u = await requireUser('/reservas/' + id); const app = getApp();
  const b = app.db.bookings.find((x) => x.id === id); if (!b) notFound();
  if (![b.renterId, b.ownerId].includes(u.id)) redirect('/reservas');
  const isOwner = u.id === b.ownerId; const now = app.now();
  const ls = b.listingIds.map((x) => app.listing(x)); const other = app.user(isOwner ? b.renterId : b.ownerId);
  const confirmed = !['REQUESTED', 'AWAITING_PAYMENT', 'REJECTED', 'EXPIRED'].includes(b.status);
  const msgs = app.db.messages.filter((m) => m.bookingId === b.id);
  const cancelPreview = b.status === 'CONFIRMED' ? D.settleCancellation(isOwner ? 'OWNER_CANCELS' : 'RENTER_CANCELS', b.quote.rentalCents, b.quote.feeCents, new Date(b.deliveryAt), now) : null;
  const depositFrom = new Date(new Date(b.deliveryAt).getTime() - 24 * D.HOUR);
  const claimOpen = b.claimDeadline ? now < new Date(b.claimDeadline) : false;
  const reviewed = app.db.reviews.some((r) => r.bookingId === b.id && r.fromId === u.id);
  const hoursToFree = (new Date(b.deliveryAt).getTime() - now.getTime()) / D.HOUR;
  return (
    <div className="wrap"><Link href="/reservas">‹ Reservas</Link>
      <h1 style={{ marginTop: 8 }}>{ls.map((l) => l.title).join(' + ')}</h1><Err e={q.error} ok={q.ok} />
      <div className="split"><div className="main">
        <p><span className="tag">{STATUS[b.status]}</span> {b.lastMinute && <span className="tag">Última hora: sin cancelación gratuita</span>}</p>
        <div className="card"><p style={{ margin: 0 }}>{isOwner ? 'Arrendatario' : 'Propietario'}: <strong>{other.name} {other.surname.charAt(0)}.</strong> · Cancelaciones en 12 meses: {other.cancellations}</p>
          <p className="muted" style={{ margin: '6px 0 0' }}>{fmtDate(b.start)} – {fmtDate(b.end)} · entrega {fmtDT(b.deliveryAt)} · {confirmed ? `Recogida: ${ls[0].zone} (la dirección exacta se la facilita el propietario por el chat)` : 'La dirección exacta aparece tras confirmar la reserva'}</p></div>

        {b.status === 'REQUESTED' && <div className="alert">{isOwner ? 'Tienes hasta ' : 'El propietario tiene hasta '}{fmtDT(b.requestExpiresAt)} para responder.</div>}
        {b.status === 'AWAITING_PAYMENT' && <div className="alert warn">Fechas retenidas. Plazo de pago: hasta {fmtDT(b.paymentExpiresAt!)}.</div>}

        <h2>Acciones</h2>
        {isOwner && b.status === 'REQUESTED' && <><Op id={b.id} op="accept" label="Aceptar" />{!u.payoutVerified && <p className="alert warn">Antes de aceptar debes verificar tu <Link href="/perfil">cuenta de cobro</Link>.</p>}<Op id={b.id} op="reject" label="Rechazar" kind="sec" /></>}
        {!isOwner && b.status === 'AWAITING_PAYMENT' && (
          <form action={bookingAction} className="card"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="op" value="pay" />
            <div className="alert warn">Fianza {D.eur(b.depositCents)}: {b.lastMinute ? 'se confirma ahora junto al pago. ' : `se ${b.depositMode === 'HOLD' ? 'retiene' : 'cobra y se reembolsa al cerrar'} 24 h antes de la entrega. `}Puede capturarse si hay una incidencia.</div>
            <p className="muted">Cancelación: gratis hasta 72 h antes; después se devuelve el 50 % del alquiler. No hay derecho de desistimiento de 14 días: son fechas concretas de ocio.</p>
            <Card />
            <label className="c"><input type="checkbox" name="terms" required />Acepto las condiciones del alquiler, la política de cancelación, que la fianza pueda capturarse si hay una incidencia y que se cobren los días de retraso</label>
            <button className="btn block" type="submit">Pagar {D.eur(b.quote.totalCents)}</button></form>)}
        {!isOwner && b.status === 'CONFIRMED' && (b.depositState === 'PENDIENTE' || b.depositState === 'FALLIDA') && (now >= depositFrom
          ? <Op id={b.id} op="deposit" label={`${b.depositMode === 'HOLD' ? 'Retener' : 'Pagar'} fianza de ${D.eur(b.depositCents)}`}><Card /></Op>
          : <p className="alert">La fianza se confirma desde {fmtDT(depositFrom.toISOString())} (24 h antes de la entrega). Te avisaremos.</p>)}
        {isOwner && b.status === 'CONFIRMED' && (['RETENIDA', 'COBRADA'].includes(b.depositState) ? <Op id={b.id} op="deliver" label="Confirmar entrega (con fotos)"><input type="hidden" name="photos" value="2" /></Op> : <p className="alert warn">No entregues el material: la fianza no está confirmada (E-29).</p>)}
        {!isOwner && b.status === 'ACTIVE' && <Op id={b.id} op="return" label="Confirmar devolución (con fotos)"><input type="hidden" name="photos" value="2" /></Op>}
        {isOwner && b.status === 'UNDER_REVIEW' && !b.receivedAt && <Op id={b.id} op="receive" label="Confirmar recepción" />}
        {b.status === 'UNDER_REVIEW' && b.receivedAt && !b.incident && <p className="alert">Plazo de reclamación hasta {fmtDT(b.claimDeadline!)}. {!claimOpen && 'Ya ha vencido: puedes cerrar la reserva.'}</p>}
        {b.status === 'UNDER_REVIEW' && b.receivedAt && !b.incident && !claimOpen && <Op id={b.id} op="close" label="Cerrar y liquidar" />}
        {b.incident && b.status === 'UNDER_REVIEW' && isOwner && <div className="card"><p>Incidencia abierta. Fianza capturada. Sube la factura de reparación (en 21 días) o, si no hay, se devuelve toda.</p>
          <Op id={b.id} op="invoice" label="Subir factura"><label className="f">Importe de la factura (€)<input type="number" name="amount" min={0} step="0.01" required /></label></Op>
          <Op id={b.id} op="noinvoice" label="Sin factura: resolver" kind="sec" /></div>}
        {(isOwner || !isOwner) && ['ACTIVE', 'UNDER_REVIEW'].includes(b.status) && !b.incident && (b.status === 'ACTIVE' || claimOpen) && <Op id={b.id} op="incident" label="Comunicar problema" kind="sec"><label className="f">Tipo<select name="type"><option>daño</option><option>no coincide</option><option>retraso</option><option>no devuelto</option><option>otro</option></select></label></Op>}
        {['REQUESTED', 'AWAITING_PAYMENT'].includes(b.status) && !isOwner && <Op id={b.id} op="cancel" label="Cancelar solicitud" kind="danger" />}
        {b.status === 'CONFIRMED' && cancelPreview && <div><p className="muted">Si cancelas ahora ({hoursToFree >= 72 ? 'con 72 h o más' : 'con menos de 72 h'}) {isOwner ? 'el arrendatario recibe el reembolso íntegro.' : `se te devuelven ${D.eur(cancelPreview.refundCents)}.`}</p><Op id={b.id} op="cancel" label="Cancelar reserva" kind="danger" /></div>}
        {b.status === 'COMPLETED' && !reviewed && <form action={bookingAction} className="card"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="op" value="review" />
          <label className="f">Valoración<select name="stars"><option value="5">5 ★</option><option value="4">4 ★</option><option value="3">3 ★</option><option value="2">2 ★</option><option value="1">1 ★</option></select></label>
          <label className="f">Comentario<textarea name="text" /></label><p className="muted">No editamos ni ocultamos valoraciones por ser negativas.</p><button className="btn block" type="submit">Publicar valoración</button></form>}
        {['REJECTED', 'EXPIRED', 'CANCELLED', 'COMPLETED'].includes(b.status) && <p className="muted">No hay más acciones disponibles.</p>}

        <h2>Chat</h2>
        <div className="alert">Los teléfonos, correos, enlaces e IBAN se ocultan hasta confirmar la reserva. Paga siempre dentro de Snowloop: fuera no hay protección ni reembolso.</div>
        <div className="chat card">{msgs.length === 0 ? <span className="muted">Aún no hay mensajes.</span> : msgs.map((m) => <div key={m.id} className={'bub ' + (m.fromId === u.id ? 'me' : '')}>{m.text}</div>)}</div>
        <form action={bookingAction} style={{ marginTop: 8 }}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="op" value="message" />
          <label className="f">Mensaje<input type="text" name="text" maxLength={1000} required /></label><button className="btn sec" type="submit">Enviar</button></form>

        <h2>Historial</h2><ul>{b.history.map((h, i) => <li key={i}><span className="muted">{fmtDT(h.at)}</span> · {h.text}</li>)}</ul>
      </div>
      <aside className="card"><h3>Resumen</h3>
        <div className="sum"><span>Alquiler ({b.quote.days} {b.quote.days === 1 ? 'día' : 'días'})</span><span>{D.eur(b.quote.rentalCents)}</span></div>
        <div className="sum"><span>Gastos de gestión</span><span>{D.eur(b.quote.feeCents)}</span></div>
        {b.lateFeeCents > 0 && <div className="sum"><span>Días de retraso</span><span>{D.eur(b.lateFeeCents)}</span></div>}
        <div className="sum t"><span>Total</span><span>{D.eur(b.quote.totalCents + b.lateFeeCents)}</span></div>
        <div className="sum"><span>Fianza ({b.depositState.toLowerCase()})</span><span>{D.eur(b.depositCents)}</span></div>
        {isOwner && <p className="muted">Recibes el 100 % del alquiler: {D.eur(b.quote.rentalCents + b.lateFeeCents)}.</p>}
        {b.refundCents > 0 && <p className="alert ok">Reembolsado: {D.eur(b.refundCents)}</p>}
      </aside></div>
    </div>
  );
}
