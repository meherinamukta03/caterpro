import { PagePlaceholder } from '@/components/common/page-placeholder';

export default async function EditPackagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <PagePlaceholder
      title="Edit package"
      description={`Package ${id} and its embedded menu items will be editable here.`}
      area="Manager dashboard"
    />
  );
}
