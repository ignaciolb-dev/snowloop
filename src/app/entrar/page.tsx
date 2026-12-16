import Link from 'next/link';
import { login } from '../actions';
import { Err } from '../ui';
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  return (
    <div className="wrap narrow"><h1>Entrar</h1><Err e={q.error} ok={q.ok} />
      <form action={login} className="card">
        <input type="hidden" name="next" value={q.next ?? '/'} />
        <label className="f">Correo<input type="email" name="email" required autoComplete="email" /></label>
        <label className="f">Contraseña<input type="password" name="password" required autoComplete="current-password" /></label>
        <button className="btn block" type="submit">Entrar</button>
      </form>
      <p><Link href="/registro">Crear una cuenta</Link> · <Link href="/dev">Cuentas de demostración</Link></p>
    </div>
  );
}
