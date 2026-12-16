import { DomainError } from './errors';
export const MIN_PASSWORD = 10;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function validateSignup(i: { name: string; surname: string; email: string; password: string; over18: boolean; terms: boolean }): void {
  if (!i.over18) throw new DomainError('E-35');
  if (!i.terms) throw new DomainError('E-04');
  if (!i.name.trim() || !i.surname.trim() || !EMAIL.test(i.email) || i.password.length < MIN_PASSWORD) throw new DomainError('E-08');
}
export function validateListing(i: { title: string; description: string; photos: number; perDayCents: number; truthfulDeclaration: boolean; ownsGear: boolean }): void {
  if (!i.truthfulDeclaration || !i.ownsGear) throw new DomainError('E-04');
  if (i.title.length < 10 || i.title.length > 80 || i.description.length < 30 || i.description.length > 1000 || i.perDayCents < 100) throw new DomainError('E-08');
  if (i.photos < 3) throw new DomainError('E-15');
}
// Chat: oculta teléfonos, correos, IBAN y enlaces hasta confirmar la reserva (4.5).
const PATTERNS: RegExp[] = [/[\w.+-]+@[\w-]+\.[\w.]+/g, /https?:\/\/\S+|www\.\S+/gi, /\b[A-Z]{2}\d{2}(?:[ ]?\d{4}){4,7}\b/g, /(?:\+?\d[\s.-]?){9,}/g];
export function maskContactData(text: string, confirmed: boolean): string {
  if (confirmed) return text;
  return PATTERNS.reduce((t, re) => t.replace(re, '[dato oculto hasta confirmar]'), text);
}
