import { CustomerBookingDetail } from '@/components/dashboard/CustomerBookingDetail';

export default async function CustomerBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerBookingDetail id={id} />;
}
