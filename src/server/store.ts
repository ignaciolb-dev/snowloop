import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { Snowloop, emptyDb } from './service';
import { FakeGateway } from './payments';
import type { Db } from './types';

const FILE = process.env.SNOWLOOP_DB ?? (process.env.VERCEL ? '/tmp/snowloop-db.json' : path.join(process.cwd(), 'data', 'db.json'));
const g = globalThis as unknown as { __sl?: Snowloop };

export function getApp(): Snowloop {
  if (g.__sl) return g.__sl;
  let db: Db = emptyDb();
  if (fs.existsSync(/*turbopackIgnore: true*/ FILE)) db = { ...emptyDb(), ...JSON.parse(fs.readFileSync(/*turbopackIgnore: true*/ FILE, "utf8")) };
  const save = () => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(db)); };
  const app = new Snowloop(db, new FakeGateway(), () => new Date(), save);
  if (db.users.length === 0) seed(app);
  g.__sl = app; return app;
}
export function resetApp(): Snowloop { g.__sl = undefined; if (fs.existsSync(FILE)) fs.rmSync(FILE); return getApp(); }
export function newSession(app: Snowloop, userId: string): string { const t = randomBytes(24).toString('hex'); app.db.sessions[t] = userId; return t; }

export const DEMO_PASSWORD = 'demo1234567';
function seed(app: Snowloop) {
  const marta = app.signup({ name: 'Marta', surname: 'García', email: 'marta@demo.es', password: DEMO_PASSWORD, over18: true, terms: true });
  app.signup({ name: 'Diego', surname: 'Ruiz', email: 'diego@demo.es', password: DEMO_PASSWORD, over18: true, terms: true });
  app.verifyPayout(marta.id);
  const base = { photos: 3, truthful: true, ownsGear: true, defects: '', seasons: 1, condition: 'bueno' as const };
  const rows: [string, string, 'esquis' | 'snowboard' | 'botas' | 'casco', number, number, number, string][] = [
    ['Esquís all mountain 170 cm', 'Esquís con fijaciones ajustables, cantos revisados esta temporada.', 'esquis', 2000, 20000, 60000, 'Pradollano'],
    ['Snowboard freestyle 154 cm', 'Tabla twin tip con fijaciones talla M, ideal para parque.', 'snowboard', 1800, 15000, 45000, 'Monachil'],
    ['Botas de esquí talla 27', 'Botas de flex medio, forros recién lavados, talla 27,5 de suela.', 'botas', 1200, 9000, 30000, 'Pradollano'],
    ['Casco adulto talla M', 'Casco con ventilación regulable y correa ajustable en buen estado.', 'casco', 600, 4000, 10000, 'Güéjar Sierra'],
  ];
  for (const [title, description, category, perDayCents, depositCents, newPriceCents, zone] of rows)
    app.createListing(marta.id, { ...base, title, description, category, brand: 'Marca de ejemplo', zone, perDayCents, depositCents, newPriceCents });
}
