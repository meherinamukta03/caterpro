import type { PaymentState } from '@/types';

export interface PaymentSummary {
  id: string;
  bookingId: string;
  bookingNumber: string;
  amountMinor: number;
  currency: string;
  status: PaymentState;
  paidAt?: string | null;
  createdAt: string;
}

export interface PaymentHistoryQuery {
  page?: number;
  limit?: number;
  bookingId?: string;
  status?: PaymentState;
}
