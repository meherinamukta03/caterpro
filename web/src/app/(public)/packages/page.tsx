import type { Metadata } from 'next';
import { Suspense } from 'react';

import { PackageCardSkeleton, PackagesCatalog } from '@/components/packages';

export const metadata: Metadata = {
  title: 'Catering Packages',
  description:
    'Explore curated Feastify catering packages for weddings, corporate events, birthdays, outdoor celebrations, and family gatherings.',
};

function CatalogFallback() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10 lg:px-8">
      <div className="h-44 w-full animate-pulse rounded-3xl border border-[#E8D8C6] bg-[#FFFFFF]" />
      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <PackageCardSkeleton key={index} />
        ))}
      </div>
    </main>
  );
}

export default function PackagesPage() {
  return (
    <Suspense fallback={<CatalogFallback />}>
      <PackagesCatalog />
    </Suspense>
  );
}
