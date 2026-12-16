import Link from 'next/link';
import { requireUser } from '@/server/session';
import { getApp } from '@/server/store';
import * as D from '@/domain';
import { Priv } from '../../priv';
export default async function Page() {
  const u = await requireUser('/perfil/anuncios'); const mine = getApp().db.listings.filter((l) => l.ownerId === u.id);
  return (<Priv cur="/perfil/anuncios" title="Mis anuncios">
    {mine.length === 0 ? <div className="card">Aún no has publicado nada. <Link href="/publicar">Publicar material</Link></div> : mine.map((l) => (
      <div className="card" key={l.id} style={{ marginBottom: 8 }}><Link href={'/anuncio/' + l.id}><strong>{l.title}</strong></Link>
        <p className="muted" style={{ margin: '4px 0 0' }}>{l.zone} · {D.eur(l.perDayCents)}/día · fianza {D.eur(l.depositCents)} · {l.rentals} alquileres · {l.active ? 'Activo' : 'Pausado'}</p></div>))}
    <Link className="btn" href="/publicar">Publicar otro</Link></Priv>);
}
