import { getApp } from '@/server/store';
import { ListingCard, CATEGORIES } from './ui';
import { addDays } from '@/domain';

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams; const app = getApp();
  const today = app.now().toISOString().slice(0, 10);
  const start = q.start || '', end = q.end || '';
  const dates = start && end && start <= end ? { start, end } : null;
  const list = app.search({ zone: q.zone, category: q.category, ...(dates ?? {}) });
  return (
    <div className="wrap">
      <form className="hero" action="/" method="get" aria-label="Buscar material">
        <h1>Tu material, cerca de la nieve</h1>
        <div className="row">
          <label className="f">¿Dónde?<input type="text" name="zone" defaultValue={q.zone} placeholder="Estación o municipio" /></label>
          <label className="f">Desde<input type="date" name="start" min={today} max={addDays(today, 60)} defaultValue={start} /></label>
          <label className="f">Hasta<input type="date" name="end" min={today} max={addDays(today, 62)} defaultValue={end} /></label>
          <label className="f">¿Qué?
            <select name="category" defaultValue={q.category ?? ''}><option value="">Todo</option>{CATEGORIES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
          </label>
          <button className="btn" type="submit" style={{ background: '#fff', color: '#1456D9', borderColor: '#fff', marginBottom: 12 }}>Buscar</button>
        </div>
      </form>
      <h2 style={{ marginTop: 0 }}>{dates ? 'Disponibles en tus fechas' : 'Material disponible'} <span className="muted">({list.length})</span></h2>
      {list.length === 0 ? <div className="card">No hay material con esos filtros. <a href="/">Borrar filtros</a></div>
        : <div className="grid">{list.map((l) => <ListingCard key={l.id} l={l} {...(dates ?? {})} />)}</div>}
      <h2>Cómo funciona</h2>
      <div className="grid">
        <div className="card"><h3>1. Busca</h3><p className="muted">Elige estación, fechas y material.</p></div>
        <div className="card"><h3>2. Reserva</h3><p className="muted">El propietario acepta y pagas en la app. No se cobra nada hasta entonces.</p></div>
        <div className="card"><h3>3. Disfruta</h3><p className="muted">Recoge en mano, esquía y devuelve.</p></div>
      </div>
    </div>
  );
}
