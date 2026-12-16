import { requireUser } from '@/server/session';
import { getApp } from '@/server/store';
import { ListingCard } from '../ui';
export default async function Page() {
  const u = await requireUser('/favoritos'); const list = getApp().favoritesOf(u.id);
  return <div className="wrap"><h1>Favoritos</h1>{list.length === 0 ? <div className="card">Aún no has guardado ningún anuncio.</div> : <div className="grid">{list.map((l) => <div key={l.id}><ListingCard l={l} />{!l.active && <span className="tag">Pausado</span>}</div>)}</div>}</div>;
}
