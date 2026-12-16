'use client';
import { useEffect, useState } from 'react';
// Aceptar y Rechazar tienen el mismo tamaño y visibilidad. Hoy no se carga ninguna cookie no esencial.
export default function CookieBanner() {
  const [open, setOpen] = useState(false);
  useEffect(() => { try { if (!localStorage.getItem('sl_cookies')) setOpen(true); } catch { setOpen(true); } }, []);
  const decide = (v: string) => { try { localStorage.setItem('sl_cookies', v); } catch {} setOpen(false); };
  if (!open) return null;
  return (
    <div className="cookies" role="dialog" aria-label="Aviso de cookies">
      <h2 style={{ margin: '0 0 6px' }}>Tus cookies</h2>
      <p style={{ margin: '0 0 12px', fontSize: 14 }}>Usamos cookies propias necesarias para que Snowloop funcione. Si nos dejas, también usaremos cookies de analítica para mejorar. Puedes aceptar, rechazar o configurar.</p>
      <div className="acts">
        <button className="btn sec" onClick={() => decide('rechazadas')}>Rechazar</button>
        <button className="btn sec" onClick={() => decide('aceptadas')}>Aceptar</button>
        <a className="btn sec" href="/legal#cookies">Configurar</a>
      </div>
    </div>
  );
}
