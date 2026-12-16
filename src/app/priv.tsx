import Link from 'next/link';
const SIDE: [string, string][] = [['Perfil y ajustes', '/perfil'], ['Mis anuncios', '/perfil/anuncios'], ['Calendario', '/perfil/calendario'], ['Ingresos', '/perfil/ingresos'], ['Cuenta de cobro', '/perfil/cobro'], ['Correo', '/perfil/correo'], ['Privacidad', '/perfil/privacidad'], ['Ayuda', '/ayuda']];
export function Priv({ cur, title, children }: { cur: string; title: string; children: React.ReactNode }) {
  return (<div className="wrap"><div className="priv"><nav aria-label="Área privada">{SIDE.map(([n, h]) => <Link key={h} href={h} aria-current={h === cur ? 'page' : undefined}>{n}</Link>)}</nav><div className="body"><h1>{title}</h1>{children}</div></div></div>);
}
