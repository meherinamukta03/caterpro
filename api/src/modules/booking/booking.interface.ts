import type { BookingStatus } from '../../constants/booking-status.js';
import type { PaymentStatus } from '../../constants/payment-status.js';

export interface BookingEventRecord {
  name: string;
  type: 'WEDDING' | 'CORPORATE' | 'BIRTHDAY' | 'OTHER';
  date: Date;
  startTime: string;
  endTime?: string;
  venue: string;
  guestCount: number;
  notes?: string;
}

export interface BookingPricingRecord {
  currency: string;
  unitPriceMinor: number;
  quantity: number;
  subtotalMinor: number;
  discountMinor: number;
  taxMinor: number;
  serviceFeeMinor: number;
  totalMinor: number;
}

export interface BookingTimelineEntry {
  status: BookingStatus;
  at: Date;
  by: string;
  note?: string;
}

export interface BookingRecord {
  id: string;
  bookingNumber: string;
  customerId: string;
  packageId: string;
  packageSnapshot: { name: string; basePriceMinor: number; currency: string };
  event: BookingEventRecord;
  pricing: BookingPricingRecord;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  assignedManagerId?: string | null;
  timeline: BookingTimelineEntry[];
}
