import type { Metadata } from 'next';

import { CustomerBookingForm } from '@/components/booking/CustomerBookingForm';

export const metadata: Metadata = {
  title: 'Booking Details',
  description: 'Submit an event booking request for your selected catering package.',
};

export default async function NewBookingPage({ searchParams }: { searchParams: Promise<{ packageId?: string }> }) {
  const { packageId } = await searchParams;
  return <CustomerBookingForm packageId={packageId ?? ''} />;
}
