import '@fontsource-variable/plus-jakarta-sans';
import './globals.css';
import Link from 'next/link';
import type { Metadata } from 'next';
import { currentUser } from '@/server/session';
import { logout } from './actions';
import CookieBanner from './CookieBanner';

export const metadata: Metadata = { title: 'Snowloop · alquila material de esquí entre particulares', description: 'Alquila esquís, snowboard y equipo cerca de la nieve.' };
export const dynamic = 'force-dynamic';

export default async function Root({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  return (
    <html lang="es"><body>
      <a href="#main" style={{ position: 'absolute', left: -9999 }}>Saltar al contenido</a>
      <header className="top"><div className="in">
        <Link href="/" className="logo">snow<span>loop</span></Link>
        <nav className="main" aria-label="Principal">
          {u ? <>
            <Link href="/favoritos">Favoritos</Link><Link href="/reservas">Reservas</Link><Link href="/mensajes">Mensajes</Link><Link href="/avisos">Avisos</Link><Link href="/perfil">Perfil</Link>
            <form action={logout}><button className="linkbtn" type="submit">Salir</button></form>
          </> : <><Link href="/entrar">Entrar</Link><Link href="/registro">Registrarme</Link></>}
          <Link className="btn" href="/publicar">Publicar</Link>
        </nav>
      </div></header>
      <main id="main">{children}</main>
      {u && <nav className="tabbar" aria-label="Principal móvil"><Link href="/">Inicio</Link><Link href="/favoritos">Favoritos</Link><Link href="/publicar">Publicar</Link><Link href="/reservas">Reservas</Link><Link href="/perfil">Perfil</Link></nav>}
      <footer className="foot">
        <Link href="/legal">Información legal</Link><Link href="/legal#privacidad">Privacidad</Link><Link href="/legal#cookies">Configurar cookies</Link>
        <span className="muted">[RAZÓN SOCIAL] · [NIF] · [DOMICILIO]</span>
      </footer>
      <CookieBanner />
    </body></html>
  );
}
