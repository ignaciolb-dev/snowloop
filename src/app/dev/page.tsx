import { notFound } from 'next/navigation';
import { getApp, DEMO_PASSWORD } from '@/server/store';
import { devAdvance, devReset, devSweep } from '../actions';
import { fmtDT } from '../ui';
export default function Page() {
  if (process.env.NODE_ENV === 'production') notFound();
  const app = getApp();
  return (
    <div className="wrap narrow"><h1>Herramientas de demostración</h1>
      <p className="alert warn">Solo en desarrollo. Los pagos son simulados y no se mueve dinero.</p>
      <div className="card"><h3>Cuentas de demostración</h3><p>marta@demo.es (propietaria, cuenta de cobro verificada) y diego@demo.es (arrendatario). Contraseña: <code>{DEMO_PASSWORD}</code></p></div>
      <div className="card" style={{ marginTop: 12 }}><h3>Reloj de la aplicación</h3><p>Ahora: {fmtDT(app.now().toISOString())} (UTC)</p>
        <form action={devAdvance} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[1, 6, 24, 72, 168].map((h) => <button key={h} className="btn sec" name="hours" value={h} type="submit">+{h} h</button>)}
        </form>
        <form action={devSweep} style={{ marginTop: 8 }}><button className="btn sec" type="submit">Ejecutar caducidades y retrasos</button></form></div>
      <form action={devReset} style={{ marginTop: 12 }}><button className="btn danger" type="submit">Borrar datos y volver a empezar</button></form>
    </div>
  );
}
