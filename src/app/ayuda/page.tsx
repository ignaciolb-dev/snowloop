import Link from 'next/link';
import { Priv } from '../priv';
const QA: [string, string][] = [
  ['¿Cuándo se me cobra?', 'Nada al solicitar. Pagas cuando el propietario acepta, en las 24 h siguientes (4 h si falta menos de 72 h).'],
  ['¿Cómo funciona la fianza?', 'Se retiene (hasta 3 días de alquiler) o se cobra y reembolsa (4 días o más) 24 h antes de la entrega. Solo se captura si hay una incidencia.'],
  ['¿Puedo cancelar?', 'Gratis hasta 72 h antes. Después se devuelve el 50 % del alquiler.'],
  ['¿Qué pasa si devuelvo tarde?', 'Cada día de retraso se cobra al precio diario. A las 48 h se abre una incidencia y se captura la fianza.'],
  ['¿Cómo cobro como propietario?', 'Verifica tu cuenta de cobro. Recibes el 100 % del alquiler al cerrar la reserva.'],
];
export default function Page() {
  return (<Priv cur="/ayuda" title="Ayuda">{QA.map(([q, a]) => <details className="card" key={q} style={{ marginBottom: 8 }}><summary style={{ fontWeight: 800, cursor: 'pointer', minHeight: 32 }}>{q}</summary><p>{a}</p></details>)}
    <p className="muted">Más detalle en la <Link href="/legal">información legal</Link>.</p></Priv>);
}
