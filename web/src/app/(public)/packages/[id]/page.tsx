import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { getPackageDetail, PackageDetail } from '@/components/packages';

interface PackageDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PackageDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  if (!id) return { title: 'Package Details' };

  try {
    const pkg = await getPackageDetail(id);
    return { title: pkg.name, description: pkg.summary };
  } catch {
    return { title: 'Package Details' };
  }
}

export default async function PackageDetailPage({ params }: PackageDetailPageProps) {
  const { id } = await params;

  if (!id) notFound();

  try {
    const pkg = await getPackageDetail(id);
    return <PackageDetail pkg={pkg} />;
  } catch {
    notFound();
  }
}
