import type { BookingStatus } from '@/constants/booking-status';
import type { PaymentStatus } from '@/constants/payment-status';
import type { Role } from '@/constants/roles';

export type UserRole = Role;
export type BookingState = BookingStatus;
export type PaymentState = PaymentStatus;

export interface Money {
  amountMinor: number;
  currency: string;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}
