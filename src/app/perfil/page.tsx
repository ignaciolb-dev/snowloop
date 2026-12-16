import { requireUser } from '@/server/session';
import { getApp } from '@/server/store';
import { verifyPayout } from '../actions';
import { Err } from '../ui';
import Link from 'next/link';
import { Priv } from '../priv';
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser('/perfil'); const q = await searchParams; const app = getApp();
  const mine = app.db.listings.filter((l) => l.ownerId === u.id);
  return (
    <Priv cur="/perfil" title={u.name + ' ' + u.surname}><Err e={q.error} ok={q.ok} />
      <div className="card"><h3>Cuenta de cobro</h3>
        {u.payoutVerified ? <p className="alert ok">Verificada. Ya puedes aceptar solicitudes.</p> : <>
          <p className="alert warn">Pendiente. Es obligatoria antes de aceptar una solicitud. En la versión real, tu identidad y datos bancarios se introducen en la pantalla del proveedor de pagos; aquí la verificación es simulada.</p>
          <form action={verifyPayout}><button className="btn" type="submit">Verificar con el proveedor (simulado)</button></form></>}
      </div>
      <h2>Mis anuncios</h2>
      {mine.length === 0 ? <div className="card">Aún no has publicado nada. <Link href="/publicar">Publicar material</Link></div> : mine.map((l) => <div className="card" key={l.id} style={{ marginBottom: 8 }}><Link href={'/anuncio/' + l.id}>{l.title}</Link> <span className="muted">· {l.zone}</span></div>)}
      <p className="muted">Correo: {u.email} · Cancelaciones: {u.cancellations}</p>
    </Priv>
  );
}
