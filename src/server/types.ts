import type { BookingStatus, Category, Condition, DepositMode, Quote } from '@/domain';
export interface User { id: string; name: string; surname: string; email: string; pass: string; verified: boolean; payoutVerified: boolean; createdAt: string; cancellations: number; marketingOptIn: boolean; }
export interface Listing {
  id: string; ownerId: string; title: string; description: string; category: Category; brand: string; zone: string;
  perDayCents: number; depositCents: number; newPriceCents: number; seasons: number; condition: Condition;
  photos: number; active: boolean; blocked: string[]; prepDays: number; rating: number; rentals: number; defects: string;
}
export interface Booking {
  id: string; renterId: string; ownerId: string; listingIds: string[]; start: string; end: string; deliveryAt: string;
  status: BookingStatus; quote: Quote; depositCents: number; depositMode: DepositMode; lastMinute: boolean;
  requestedAt: string; requestExpiresAt: string; acceptedAt?: string; paymentExpiresAt?: string;
  paymentId?: string; depositRef?: string; depositState: 'PENDIENTE' | 'RETENIDA' | 'COBRADA' | 'LIBERADA' | 'CAPTURADA' | 'REEMBOLSADA' | 'FALLIDA';
  deliveredAt?: string; returnedAt?: string; receivedAt?: string; claimDeadline?: string; dueAt: string;
  lateFeeCents: number; incident?: { openedAt: string; type: string; invoiceCents: number | null };
  refundCents: number; ownerPayoutCents: number; message: string; history: { at: string; text: string }[];
  rated?: boolean;
}
export interface Review { id: string; bookingId: string; fromId: string; toId: string; stars: number; text: string; at: string; }
export interface Message { id: string; bookingId: string; fromId: string; text: string; at: string; }
export interface Db { users: User[]; listings: Listing[]; bookings: Booking[]; reviews: Review[]; messages: Message[]; payments: PaymentRecord[]; clockOffsetMs: number; seq: number; sessions: Record<string, string>; favorites: Record<string, string[]>; }
export interface PaymentRecord { id: string; bookingId: string; kind: 'RENTAL' | 'DEPOSIT' | 'LATE_FEE'; op: 'CHARGE' | 'HOLD' | 'CAPTURE' | 'RELEASE' | 'REFUND' | 'PAYOUT'; amountCents: number; at: string; key: string; }
