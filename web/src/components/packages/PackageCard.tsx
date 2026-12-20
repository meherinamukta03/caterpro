'use client';

import { motion, type Variants } from 'framer-motion';
import { ArrowUpRight, ChefHat, Sparkles, Users } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { isImgBBDirectImageUrl } from '@/constants/images';
import { PUBLIC_ROUTES } from '@/constants/routes';
import type { PackageSummary } from '@/types/domain';
import { formatPackagePrice } from '@/utils/format';

export const packageCardVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
};

export function PackageImagePlaceholder({ label }: { label: string }) {
  return (
    <div
      role="img"
      aria-label={`${label} image is not available`}
      className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#F3E9DC] to-[#E8D8C6] px-4 text-center"
    >
      <ChefHat className="size-8 text-[#854653]" strokeWidth={1.6} aria-hidden="true" />
      <span className="mt-2 text-xs font-medium text-[#493B38]/70">Image coming soon</span>
    </div>
  );
}

export function PackageCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-4 shadow-sm">
      <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-[#F3E9DC]" />
      <div className="mt-5 h-4 w-2/3 animate-pulse rounded bg-[#E8D8C6]" />
      <div className="mt-3 h-3 w-full animate-pulse rounded bg-[#F3E9DC]" />
      <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-[#F3E9DC]" />
      <div className="mt-5 space-y-2 border-t border-[#E8D8C6]/70 pt-4">
        <div className="flex justify-between gap-4">
          <div className="h-3 w-24 animate-pulse rounded bg-[#F3E9DC]" />
          <div className="h-3 w-16 animate-pulse rounded bg-[#E8D8C6]" />
        </div>
        <div className="flex justify-between gap-4">
          <div className="h-3 w-24 animate-pulse rounded bg-[#F3E9DC]" />
          <div className="h-3 w-14 animate-pulse rounded bg-[#E8D8C6]" />
        </div>
      </div>
      <div className="mt-5 h-10 w-full animate-pulse rounded-full bg-[#E8D8C6]" />
    </div>
  );
}

interface PackageCardProps {
  pkg: PackageSummary;
  animateOnMount?: boolean;
  index?: number;
}

export function PackageCard({ pkg, animateOnMount = false, index = 0 }: PackageCardProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [pkg.imageUrl]);

  const showImage = Boolean(pkg.imageUrl && isImgBBDirectImageUrl(pkg.imageUrl) && !imageFailed);

  const guestRange =
    pkg.maxGuests && pkg.maxGuests > pkg.minGuests
      ? `${pkg.minGuests} (up to ${pkg.maxGuests})`
      : `${pkg.minGuests}`;

  return (
    <motion.article
      variants={packageCardVariants}
      initial={animateOnMount ? { opacity: 0, y: 18 } : undefined}
      animate={animateOnMount ? { opacity: 1, y: 0 } : undefined}
      transition={
        animateOnMount
          ? { duration: 0.35, ease: 'easeOut', delay: Math.min(index * 0.04, 0.24) }
          : { type: 'spring', stiffness: 260, damping: 22 }
      }
      whileHover={{ y: -4 }}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] shadow-sm transition-shadow duration-200 hover:border-[#D9B9B0] hover:shadow-lg"
    >
      <div className="relative aspect-[16/10] w-full max-w-full overflow-hidden bg-[#F3E9DC]">
        {showImage && pkg.imageUrl ? (
          <Image
            src={pkg.imageUrl}
            alt={pkg.imageAlt || `${pkg.name} catering presentation`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={() => setImageFailed(true)}
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <PackageImagePlaceholder label={pkg.name} />
        )}

        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
          <span className="max-w-[65%] truncate rounded-full bg-[#854653] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#FFFFFF] shadow-sm">
            {pkg.categoryName}
          </span>

          {pkg.isFeatured ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFFFFF]/95 px-2.5 py-1 text-[11px] font-semibold text-[#854653] shadow-sm ring-1 ring-[#D9B9B0]">
              <Sparkles className="size-3 text-[#A65D6A]" strokeWidth={2} aria-hidden="true" />
              Featured
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-1 text-lg font-semibold text-[#493B38]" title={pkg.name}>
          {pkg.name}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#493B38]/75">{pkg.summary}</p>

        <div className="mt-auto space-y-2 border-t border-[#E8D8C6]/80 pt-5 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[#493B38]/70">Price per person</span>
            <strong className="shrink-0 text-right text-base font-semibold text-[#854653]">
              {formatPackagePrice(pkg.pricePerPerson, pkg.currency)}
            </strong>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[#493B38]/70">
              <Users className="size-3.5 shrink-0 text-[#A65D6A]" strokeWidth={1.8} aria-hidden="true" />
              Minimum guests
            </span>
            <strong className="truncate text-right text-sm font-medium text-[#493B38]">
              {guestRange}
            </strong>
          </div>
        </div>

        <motion.div whileHover={{ scale: 1.015 }} whileTap={{ scale: 0.985 }} className="mt-5">
          <Link
            href={`${PUBLIC_ROUTES.PACKAGES}/${pkg.id}`}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#A65D6A] px-4 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF]"
          >
            View Details
            <ArrowUpRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </motion.div>
      </div>
    </motion.article>
  );
}
