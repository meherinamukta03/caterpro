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

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export type PackageSort = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

export interface PackageSummary {
  id: string;
  name: string;
  slug: string;
  summary: string;
  pricePerPerson: number;
  currency: string;
  minGuests: number;
  maxGuests?: number;
  categoryName: string;
  imageUrl: string | null;
  imageAlt: string | null;
  isFeatured: boolean;
}

export interface PackageListQueryParams {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  guestCount?: number;
  featured?: boolean;
  sort?: PackageSort;
  page?: number;
  limit?: number;
}

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
}

export interface ContactMessageInput {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

/** Only non-sensitive identifiers are returned after a successful submission. */
export interface ContactSubmissionResult {
  id: string;
  submittedAt: string;
}
