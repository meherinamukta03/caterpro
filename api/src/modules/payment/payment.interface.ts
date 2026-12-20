import type { PaymentStatus } from '../../constants/payment-status.js';

export interface PaymentRecord {
  id: string;
  bookingId: string;
  customerId: string;
  provider?: string;
  providerRef?: string | null;
  amountMinor: number;
  currency: string;
  status: PaymentStatus;
  checkoutUrl?: string | null;
  paidAt?: Date | null;
  failureReason?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutRequest {
  bookingId: string;
}
