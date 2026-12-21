import type { Metadata } from 'next';

import { PagePlaceholder } from '@/components/common/page-placeholder';

export const metadata: Metadata = {
  title: 'Booking Details',
  description:
    'Review your selected Feastify catering package and enter your event details to continue the booking.',
};

interface NewBookingPageProps {
  searchParams: Promise<{ packageId?: string }>;
}

export default async function NewBookingPage({ searchParams }: NewBookingPageProps) {
  const { packageId } = await searchParams;

  return (
    <PagePlaceholder
      title="Booking details"
      description={
        packageId
          ? `Event details and guest information for package ${packageId} will be collected here.`
          : 'Choose a catering package to start a booking.'
      }
      area="Public booking flow"
    />
  );
}
