import { PagePlaceholder } from '@/components/common/page-placeholder';

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <PagePlaceholder
      title="Package details"
      description={`Detail view for package ${id} will be implemented here.`}
      area="Public catalog"
    />
  );
}
