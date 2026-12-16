import Link from 'next/link';
import { requireUser } from '@/server/session';
import { Priv } from '../../priv';
export default async function Page() {
  await requireUser('/perfil/privacidad');
  return (<Priv cur="/perfil/privacidad" title="Privacidad"><div className="card">
    <p>Puedes descargar tus datos, corregirlos, pedir que los borremos o retirar consentimientos. Las reservas y pagos se conservan 6 años por obligación legal.</p>
    <p className="alert warn">En esta versión de prueba, estas solicitudes aún no están automatizadas: se harán escribiendo a [CORREO DE PRIVACIDAD].</p>
    <Link href="/legal#privacidad">Leer la política de privacidad</Link></div></Priv>);
}
