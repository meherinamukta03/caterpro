import { PagePlaceholder } from '@/components/common/page-placeholder';

export default async function CustomerBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <PagePlaceholder
      title="Booking details"
      description={`Event progress and timeline for booking ${id} will be shown here.`}
      area="Customer dashboard"
    />
  );
}
