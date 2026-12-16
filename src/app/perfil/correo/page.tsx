import { requireUser } from '@/server/session';
import { Priv } from '../../priv';
export default async function Page() {
  const u = await requireUser('/perfil/correo');
  return (<Priv cur="/perfil/correo" title="Correo"><div className="card">
    <p>Correo de la cuenta: <strong>{u.email}</strong></p>
    <p>Avisos de reservas, pagos y plazos: <strong>siempre activos</strong> (son necesarios para el servicio).</p>
    <p>Novedades y promociones: <strong>{u.marketingOptIn ? 'Activadas' : 'Desactivadas'}</strong>. Cada correo de novedades incluye un enlace para darte de baja en un clic.</p>
  </div></Priv>);
}
