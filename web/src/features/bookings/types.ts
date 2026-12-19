import type { BookingState, PaymentState } from '@/types';

export type EventType = 'WEDDING' | 'CORPORATE' | 'BIRTHDAY' | 'OTHER';

export interface BookingEvent {
  name: string;
  type: EventType;
  date: string;
  startTime: string;
  endTime?: string;
  venue: string;
  guestCount: number;
  notes?: string;
}

export interface BookingSummary {
  id: string;
  bookingNumber: string;
  status: BookingState;
  paymentStatus: PaymentState;
  eventDate: string;
  guestCount: number;
  totalMinor: number;
  currency: string;
  createdAt: string;
}

export interface BookingTimelineEntry {
  id: string;
  status: BookingState;
  note?: string;
  createdAt: string;
}

export interface BookingDetail extends BookingSummary {
  event: BookingEvent;
  packageId: string;
  packageName: string;
  assignedManagerId?: string | null;
  timeline: BookingTimelineEntry[];
}
