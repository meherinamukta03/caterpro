import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { getPackageDetail, PackageDetail } from '@/components/packages';

interface PackageDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PackageDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  if (!id) return { title: 'Package Details' };

  const pkg = await getPackageDetail(id);
  return {
    title: pkg.name,
    description: pkg.summary,
  };
}

export default async function PackageDetailPage({ params }: PackageDetailPageProps) {
  const { id } = await params;

  if (!id) notFound();

  const pkg = await getPackageDetail(id);

  return <PackageDetail pkg={pkg} />;
}
