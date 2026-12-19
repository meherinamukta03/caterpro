import { PagePlaceholder } from '@/components/common/page-placeholder';

export default function ManagerPaymentsPage() {
  return (
    <PagePlaceholder
      title="Transactions"
      description="Read-only payment history and transaction monitoring. Managers cannot manually mark payments as paid."
      area="Manager dashboard"
    />
  );
}
