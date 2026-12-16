import { DomainError } from './errors';
export type Category = 'esquis' | 'snowboard' | 'botas' | 'ropa' | 'gafas' | 'casco' | 'protecciones' | 'accesorios' | 'bastones';
// Topes de precio nuevo por categoría [P], en céntimos.
export const CATEGORY_CAP: Record<Category, number> = {
  esquis: 100_000, snowboard: 80_000, botas: 50_000, ropa: 50_000, gafas: 25_000,
  casco: 20_000, protecciones: 20_000, accesorios: 20_000, bastones: 15_000,
};
export type Condition = 'nuevo' | 'muy_bueno' | 'bueno' | 'aceptable';
export const CONDITION_FACTOR: Record<Condition, number> = { nuevo: 1.0, muy_bueno: 1.0, bueno: 0.9, aceptable: 0.8 };
export const MAX_DEPOSIT_SHARE = 0.8; // acordado: 80 %
export function ageFactor(seasons: number): number {
  if (seasons < 1) return 0.9;
  if (seasons <= 2) return 0.8;
  if (seasons <= 4) return 0.6;
  return 0.4;
}
export function requiresInvoice(category: Category, newPriceCents: number): boolean {
  return newPriceCents > CATEGORY_CAP[category];
}
// Fianza máxima = 80 % × (precio nuevo con tope × factor de antigüedad × factor de estado).
export function maxDeposit(a: { category: Category; newPriceCents: number; seasons: number; condition: Condition; hasInvoice?: boolean }): number {
  if (requiresInvoice(a.category, a.newPriceCents) && !a.hasInvoice) throw new DomainError('E-18');
  const base = Math.min(a.newPriceCents, CATEGORY_CAP[a.category]);
  return Math.floor(MAX_DEPOSIT_SHARE * base * ageFactor(a.seasons) * CONDITION_FACTOR[a.condition]);
}
export function validateDeposit(depositCents: number, max: number): void {
  if (!Number.isInteger(depositCents) || depositCents < 0 || depositCents > max) throw new DomainError('E-17');
}
// RN-12 y RN-13: hasta 3 días, retención en tarjeta; desde 4, cobro y reembolso al cerrar.
export type DepositMode = 'HOLD' | 'CHARGE';
export function depositMode(days: number): DepositMode { return days <= 3 ? 'HOLD' : 'CHARGE'; }
export const sumDeposits = (items: number[]) => items.reduce((a, b) => a + b, 0); // RN-11
