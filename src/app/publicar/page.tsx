import Link from 'next/link';
import { requireUser } from '@/server/session';
import { createListing } from '../actions';
import { Err, CATEGORIES } from '../ui';
import { CATEGORY_CAP, eur } from '@/domain';
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser('/publicar'); const q = await searchParams;
  return (
    <div className="wrap narrow"><h1>Publicar material</h1>
      <p className="muted">Entrega solo en mano. Recibes el 100 % del alquiler; los gastos de gestión los paga quien alquila.</p><Err e={q.error} />
      <form action={createListing} className="card">
        <label className="f">Categoría<select name="category">{CATEGORIES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
        <label className="f">Título (10 a 80 caracteres)<input type="text" name="title" required minLength={10} maxLength={80} /></label>
        <label className="f">Descripción (30 a 1.000 caracteres)<textarea name="description" required minLength={30} maxLength={1000} /></label>
        <div className="row"><label className="f">Marca<input type="text" name="brand" /></label><label className="f">Zona de entrega<input type="text" name="zone" required placeholder="Pradollano" /></label></div>
        <div className="row">
          <label className="f">Estado<select name="condition" defaultValue="bueno"><option value="nuevo">Nuevo</option><option value="muy_bueno">Muy bueno</option><option value="bueno">Bueno</option><option value="aceptable">Aceptable</option></select></label>
          <label className="f">Temporadas de uso<input type="number" name="seasons" min={0} defaultValue={1} /></label>
        </div>
        <label className="f">Defectos y reparaciones<textarea name="defects" /></label>
        <label className="f">Número de fotos (de 3 a 10)<input type="number" name="photos" min={0} max={10} defaultValue={3} /></label>
        <div className="row">
          <label className="f">Precio por día (€)<input type="number" name="price" min={1} step="0.5" required /></label>
          <label className="f">Precio de compra nuevo (€)<input type="number" name="newPrice" min={1} step="1" required /></label>
          <label className="f">Fianza (€)<input type="number" name="deposit" min={0} step="1" required /></label>
        </div>
        <p className="muted">La fianza máxima es el 80 % del precio nuevo (con tope por categoría, p. ej. esquís {eur(CATEGORY_CAP.esquis)}) por la antigüedad y el estado. Si la superas, te avisamos.</p>
        <label className="c"><input type="checkbox" name="invoice" />Tengo la factura de compra (necesaria si el precio nuevo supera el tope)</label>
        <label className="c"><input type="checkbox" name="own" required />Alquilo como particular y el material es mío</label>
        <label className="c"><input type="checkbox" name="truthful" required />Declaro que la descripción es veraz. No es una certificación técnica</label>
        <p className="muted">Al publicar aceptas las <Link href="/legal#terminos">condiciones</Link>.</p>
        <button className="btn block" type="submit">Publicar</button>
      </form>
    </div>
  );
}
