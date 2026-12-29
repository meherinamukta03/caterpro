import { isAxiosError } from 'axios';

import { apiClient } from '@/lib/axios';
import type { ApiSuccessEnvelope } from '@/types/domain';

const VALIDATION_FIELD_LABELS: Record<string, string> = {
  categoryId: 'Catering category',
  name: 'Package name',
  summary: 'Short summary',
  description: 'Description',
  images: 'Cover image URL',
  basePriceMinor: 'Per person price',
  currency: 'Currency',
  pricing: 'Pricing',
  capacity: 'Guest limits',
  menus: 'Menu items',
  leadTimeHours: 'Lead time',
};

interface ApiErrorPayload {
  error?: {
    message?: string;
    details?: { fieldErrors?: Record<string, string[] | undefined> };
  };
}

/** Returns the first server validation message per field, keyed by API field name. */
export function getValidationFieldErrors(error: unknown): Record<string, string> {
  if (!isAxiosError(error)) return {};

  const fieldErrors = (error.response?.data as ApiErrorPayload | undefined)?.error?.details
    ?.fieldErrors;
  if (!fieldErrors) return {};

  const result: Record<string, string> = {};
  for (const [field, messages] of Object.entries(fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0 && messages[0]) {
      result[field] = messages[0];
    }
  }
  return result;
}

export function getManagerApiErrorMessage(error: unknown, subject = 'your request'): string {
  if (isAxiosError(error)) {
    const payload = error.response?.data as ApiErrorPayload | undefined;
    const fieldDetails = Object.entries(getValidationFieldErrors(error))
      .map(([field, message]) => `${VALIDATION_FIELD_LABELS[field] ?? field}: ${message}`)
      .join('; ');
    if (fieldDetails) {
      return `${payload?.error?.message ?? 'Please check the submitted data.'} ${fieldDetails}`;
    }
    if (payload?.error?.message) return payload.error.message;
    if (!error.response) {
      return 'Unable to reach CaterPro. Check your connection and try again.';
    }
  }

  return `We could not complete ${subject} right now. Please try again.`;
}

export interface ManagerBooking {
  id: string; bookingNumber: string; customerName: string; customerEmail: string; customerPhone: string;
  packageName: string; eventName: string; eventType: string; eventDate: string; eventTime?: string; venue: string;
  guestCount: number; notes?: string | null; totalMinor: number; currency: string;
  status: 'PENDING' | 'CONFIRMED' | 'PREPARATION' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'REJECTED';
  paymentStatus: string;
}

export interface ManagedMenuItem { id?: string; name: string; description: string; imageUrl: string; foodCategory: string }
export interface ManagedPackage {
  id: string; categoryId: string; categoryName: string; name: string; slug: string; summary: string; description: string;
  basePriceMinor: number; currency: string; pricing: { type: 'FIXED' | 'PER_PERSON'; minGuests?: number; maxGuests?: number };
  capacity: { minGuests: number; maxGuests: number }; menus: Array<{ id?: string; title: string; items: ManagedMenuItem[] }>;
  inclusions: string[]; exclusions: string[]; images: Array<{ url: string; alt?: string; isPrimary: boolean }>;
  leadTimeHours: number; durationHours: number | null; serviceAreas: string[];
  availability: { isActive: boolean }; approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED'; createdAt: string; updatedAt: string;
}

export interface ManagerDashboardData {
  stats: { totalPackages: number; totalBookingRequests: number; confirmedBookings: number; completedEvents: number; totalRevenueMinor: number; completedAwaitingPayment: number; successfulTransactions: number; pendingPayments: number; currency: string };
  recentBookings: ManagerBooking[];
  upcomingEvents: ManagerBooking[];
  bookingStatusDistribution: Array<{ status: string; count: number }>;
  monthlyRevenue: Array<{ year: number; month: number; label: string; revenueMinor: number; transactions: number }>;
  popularPackages: Array<{packageId:string;packageName:string;packageImage:string|null;categoryName:string;pricePerPersonMinor:number;currency:string;bookingCount:number}>;
  awaitingPayments: Array<{id:string;customerName:string;packageName:string;eventDate:string;guestCount:number;totalMinor:number;currency:string;paymentStatus:string}>;
  paymentStatusDistribution: Array<{status:string;count:number}>;
}

export interface ManagerPayment {
  id: string; bookingId: string; bookingNumber: string; packageName: string; customerName: string;
  amountMinor: number; currency: string; status: string; provider?: string; providerRef?: string; paidAt?: string; createdAt: string;
}

export interface ManagedPackageInput {
  categoryId: string; name: string; summary: string; description: string; images: Array<{ url: string; alt: string; isPrimary: boolean }>;
  basePriceMinor: number; currency: string; pricing: { type: 'PER_PERSON'; minGuests: number; maxGuests: number };
  capacity: { minGuests: number; maxGuests: number };
  menus: Array<{ title: string; items: Array<{ name: string; description?: string; imageUrl?: string | null; foodCategory: string }> }>;
  inclusions: string[]; exclusions: string[]; leadTimeHours: number; serviceAreas: string[]; tags: string[];
};

export async function getManagerDashboard() {
  const response = await apiClient.get<ApiSuccessEnvelope<ManagerDashboardData>>('/manager/dashboard');
  return response.data.data;
}
export async function getManagedPackages() {
  const response = await apiClient.get<ApiSuccessEnvelope<ManagedPackage[]>>('/manager/packages');
  return response.data.data;
}
export async function getManagedPackage(id: string) {
  const response = await apiClient.get<ApiSuccessEnvelope<ManagedPackage>>(`/manager/packages/${encodeURIComponent(id)}`);
  return response.data.data;
}
export async function createManagedPackage(input: ManagedPackageInput) {
  const response = await apiClient.post<ApiSuccessEnvelope<ManagedPackage>>('/manager/packages', input);
  return response.data.data;
}
export async function updateManagedPackage(id: string, input: ManagedPackageInput) {
  const response = await apiClient.patch<ApiSuccessEnvelope<ManagedPackage>>(`/manager/packages/${encodeURIComponent(id)}`, input);
  return response.data.data;
}
export async function deleteManagedPackage(id: string) {
  await apiClient.delete(`/manager/packages/${encodeURIComponent(id)}`);
}
export async function getManagerBookings(status?: string) {
  const response = await apiClient.get<ApiSuccessEnvelope<ManagerBooking[]>>('/manager/bookings', { params: status ? { status } : undefined });
  return response.data.data;
}
export async function getManagerBooking(id: string) {
  const response = await apiClient.get<ApiSuccessEnvelope<Record<string, unknown>>>(`/manager/bookings/${encodeURIComponent(id)}`);
  return response.data.data;
}
export async function changeManagerBookingStatus(id: string, status: 'CONFIRMED' | 'PREPARATION' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED') {
  const response = await apiClient.patch<ApiSuccessEnvelope<ManagerBooking>>(`/manager/bookings/${encodeURIComponent(id)}/status`, { status });
  return response.data.data;
}
export async function getManagerEvents(group: 'pending' | 'upcoming' | 'ongoing' | 'completed') {
  const response = await apiClient.get<ApiSuccessEnvelope<ManagerBooking[]>>('/manager/events', { params: { group } });
  return response.data.data;
}
export async function getManagerPayments() {
  const response = await apiClient.get<ApiSuccessEnvelope<ManagerPayment[]>>('/manager/payments');
  return response.data.data;
}
