import Link from 'next/link';
import { signup } from '../actions';
import { Err } from '../ui';
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  return (
    <div className="wrap narrow"><h1>Crear cuenta</h1><Err e={q.error} />
      <form action={signup} className="card">
        <label className="f">Nombre<input type="text" name="name" required autoComplete="given-name" /></label>
        <label className="f">Apellidos<input type="text" name="surname" required autoComplete="family-name" /></label>
        <label className="f">Correo<input type="email" name="email" required autoComplete="email" /></label>
        <label className="f">Contraseña (10 caracteres o más)<input type="password" name="password" required minLength={10} autoComplete="new-password" /></label>
        <label className="c"><input type="checkbox" name="over18" required />Declaro que tengo 18 años o más (obligatorio)</label>
        <label className="c"><input type="checkbox" name="terms" required />Acepto los&nbsp;<Link href="/legal#terminos">Términos del servicio</Link>&nbsp;(obligatorio)</label>
        <label className="c"><input type="checkbox" name="marketing" />Quiero recibir novedades por correo (opcional)</label>
        <p className="muted">Tratamos tus datos para gestionar tu cuenta. Más información en la <Link href="/legal#privacidad">Política de privacidad</Link>.</p>
        <button className="btn block" type="submit">Crear cuenta</button>
      </form>
      <p>¿Ya tienes cuenta? <Link href="/entrar">Entrar</Link></p>
    </div>
  );
}
