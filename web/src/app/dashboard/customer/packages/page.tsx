import { Suspense } from 'react';

import { PackageCardSkeleton, PackagesCatalog } from '@/components/packages';

export default function CustomerPackagesPage() {
  return <Suspense fallback={<main className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <PackageCardSkeleton key={index} />)}</main>}><PackagesCatalog /></Suspense>;
}
