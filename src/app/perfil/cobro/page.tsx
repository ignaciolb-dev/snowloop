import { requireUser } from '@/server/session';
import { verifyPayout } from '../../actions';
import { Priv } from '../../priv';
export default async function Page() {
  const u = await requireUser('/perfil/cobro');
  return (<Priv cur="/perfil/cobro" title="Cuenta de cobro"><div className="card">
    {u.payoutVerified ? <p className="alert ok">Verificada. Ya puedes aceptar solicitudes.</p> : <>
      <p className="alert warn">Obligatoria antes de aceptar una solicitud. En la versión real, identidad y datos bancarios se introducen en la pantalla del proveedor de pagos; Snowloop no los guarda.</p>
      <form action={verifyPayout}><button className="btn" type="submit">Verificar con el proveedor (simulado)</button></form></>}
  </div></Priv>);
}
