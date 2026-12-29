import { apiClient } from '@/lib/axios';
import type { ApiSuccessEnvelope, PaginationMeta } from '@/types/domain';

export interface CustomerBooking {
  id: string;
  bookingNumber: string;
  packageId: string;
  packageName: string;
  packageSnapshot: { name: string; basePriceMinor: number; currency: string };
  event: { name: string; type: string; date: string; startTime: string; endTime?: string; venue: string; guestCount: number; notes?: string };
  pricing: { currency: string; unitPriceMinor: number; quantity: number; subtotalMinor: number; totalMinor: number };
  status: 'PENDING' | 'CONFIRMED' | 'PREPARATION' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'REJECTED';
  paymentStatus: 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  timeline: Array<{ status: string; at: string; note?: string }>;
  createdAt: string;
  package?: { name: string; summary: string; description: string; pricePerPersonMinor: number; currency: string; menus: Array<{ title: string; items: Array<{ name: string; description?: string }> }>; inclusions: string[]; images: Array<{ url: string; alt?: string }> };
}

export interface CustomerDashboardData {
  stats: { totalBookings: number; pendingRequests: number; confirmedBookings: number; completedEvents: number; totalAmountPaidMinor: number; currency: string };
  recentBookings: Array<{ id: string; bookingNumber: string; packageName: string; eventDate: string; guestCount: number; totalMinor: number; currency: string; status: CustomerBooking['status']; paymentStatus: CustomerBooking['paymentStatus'] }>;
  bookingStatusDistribution: Array<{status:string;count:number}>;
  paymentStatusDistribution: Array<{status:string;count:number}>;
  monthlyPaymentSummary: Array<{year:number;month:number;label:string;revenueMinor:number;transactions:number}>;
}

export interface CustomerPayment {
  id: string;
  bookingId: string;
  bookingNumber: string;
  packageName: string;
  eventDate: string | null;
  provider: string;
  transactionId: string | null;
  amountMinor: number;
  currency: string;
  status: string;
  paidAt: string | null;
  createdAt: string;
}

export async function getCustomerDashboard() {
  const response = await apiClient.get<ApiSuccessEnvelope<CustomerDashboardData>>('/bookings/customer/dashboard');
  return response.data.data;
}

export async function getCustomerBookings(page = 1) {
  const response = await apiClient.get<ApiSuccessEnvelope<CustomerBooking[]>>('/bookings', { params: { page, limit: 20 } });
  return { items: response.data.data, meta: response.data.meta as PaginationMeta | undefined };
}

export async function getCustomerBooking(id: string) {
  const response = await apiClient.get<ApiSuccessEnvelope<CustomerBooking>>(`/bookings/${encodeURIComponent(id)}`);
  return response.data.data;
}

export type BookingEventType =
  | 'WEDDING'
  | 'CORPORATE'
  | 'BIRTHDAY'
  | 'ANNIVERSARY'
  | 'ENGAGEMENT'
  | 'FAMILY_GATHERING'
  | 'OTHER';

export interface CreateCustomerBooking {
  packageId: string;
  event: { name: string; type: BookingEventType; date: string; startTime: string; endTime?: string; venue: string; guestCount: number; notes?: string };
  contact: { name: string; email: string; phone: string };
}

export async function createCustomerBooking(values: CreateCustomerBooking) {
  const response = await apiClient.post<ApiSuccessEnvelope<CustomerBooking>>('/bookings', values);
  return response.data.data;
}

export async function cancelCustomerBooking(id: string, reason?: string) {
  const response = await apiClient.patch<ApiSuccessEnvelope<CustomerBooking>>(`/bookings/${encodeURIComponent(id)}/cancel`, { reason });
  return response.data.data;
}

export async function getCustomerPayments() {
  const response = await apiClient.get<ApiSuccessEnvelope<CustomerPayment[]>>('/payments');
  return response.data.data;
}

export async function createStripeCheckout(bookingId: string) {
  const response = await apiClient.post<ApiSuccessEnvelope<{ checkoutUrl: string }>>('/payments/checkout', { bookingId });
  return response.data.data;
}
