import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getApp } from './store';
export async function currentUser() {
  const app = getApp(); app.sweep();
  const t = (await cookies()).get('sl_session')?.value;
  const id = t ? app.db.sessions[t] : undefined;
  return id ? app.db.users.find((u) => u.id === id) ?? null : null;
}
export async function requireUser(next = '/') { const u = await currentUser(); if (!u) redirect('/entrar?next=' + encodeURIComponent(next)); return u; }
