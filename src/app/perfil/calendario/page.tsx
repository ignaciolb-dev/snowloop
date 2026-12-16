import Link from 'next/link';
import { requireUser } from '@/server/session';
import { getApp } from '@/server/store';
import { Priv } from '../../priv';
const L: Record<string, string> = { OCUPADO: 'Ocup.', RETENIDO: 'Ret.', BLOQUEADO: 'Bloq.' };
export default async function Page() {
  const u = await requireUser('/perfil/calendario'); const app = getApp(); const mine = app.db.listings.filter((l) => l.ownerId === u.id);
  return (<Priv cur="/perfil/calendario" title="Calendario">
    <p className="muted">Días con reserva (Ocup.), retenidos a la espera de pago (Ret.) o bloqueados por ti (Bloq.).</p>
    {mine.length === 0 ? <div className="card">No tienes anuncios.</div> : mine.map((l) => {
      const st = app.calendar(l.id); const days = Object.entries(st).filter(([, v]) => v !== 'LIBRE').sort();
      return (<div className="card" key={l.id} style={{ marginBottom: 8 }}><Link href={'/anuncio/' + l.id}><strong>{l.title}</strong></Link>
        {days.length === 0 ? <p className="muted">Todo libre.</p> : <ul>{days.map(([d, v]) => <li key={d}>{d}: {L[v as string] ?? v}</li>)}</ul>}</div>);
    })}</Priv>);
}
