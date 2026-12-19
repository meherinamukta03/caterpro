import { PagePlaceholder } from '@/components/common/page-placeholder';

export default async function ManagerBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <PagePlaceholder
      title="Manage booking"
      description={`Status progression and event details for booking ${id} will be shown here.`}
      area="Manager dashboard"
    />
  );
}
