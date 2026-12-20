'use client';

import { isAxiosError } from 'axios';
import { motion, type Variants } from 'framer-motion';
import { ArrowUpRight, ChefHat, RefreshCw } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { isImgBBDirectImageUrl } from '@/constants/images';
import { API_ROUTES, PUBLIC_ROUTES } from '@/constants/routes';
import { apiClient } from '@/lib/axios';

interface FeaturedPackage {
  id: string;
  name: string;
  slug: string;
  summary: string;
  pricePerPerson: number;
  currency: string;
  minGuests: number;
  categoryName: string;
  imageUrl: string | null;
  imageAlt: string | null;
}

interface FeaturedPackagesResponse {
  success: boolean;
  data: FeaturedPackage[];
}

type LoadState = 'loading' | 'ready' | 'error';

const sectionVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: 'easeOut', staggerChildren: 0.06 },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
};

function formatPrice(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: currency || 'BDT',
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency || 'BDT'} ${value.toFixed(0)}`;
  }
}

function friendlyError(error: unknown): string {
  if (isAxiosError(error)) {
    if (error.response?.status === 503) {
      return 'Package data is temporarily unavailable. Please try again shortly.';
    }
    if (!error.response) {
      return 'Unable to reach the package service. Check your connection and try again.';
    }
  }

  return 'We could not load featured packages right now. Please try again.';
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-4 shadow-sm">
      <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-[#F3E9DC]" />
      <div className="mt-5 h-4 w-2/3 animate-pulse rounded bg-[#E8D8C6]" />
      <div className="mt-3 h-3 w-full animate-pulse rounded bg-[#F3E9DC]" />
      <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-[#F3E9DC]" />
      <div className="mt-6 h-10 w-full animate-pulse rounded-full bg-[#E8D8C6]" />
    </div>
  );
}

function ImagePlaceholder({ label }: { label: string }) {
  return (
    <div
      role="img"
      aria-label={`${label} image is not available`}
      className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#F3E9DC] to-[#E8D8C6] text-center"
    >
      <ChefHat className="size-8 text-[#854653]" strokeWidth={1.6} aria-hidden="true" />
      <span className="mt-2 text-xs font-medium text-[#493B38]/70">
        Image coming soon
      </span>
    </div>
  );
}

function PackageCard({ pkg }: { pkg: FeaturedPackage }) {
  const showImage = Boolean(pkg.imageUrl && isImgBBDirectImageUrl(pkg.imageUrl));

  return (
    <motion.article
      variants={cardVariants}
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] shadow-sm hover:shadow-lg"
    >
      <div className="relative aspect-[16/10] w-full max-w-full overflow-hidden bg-[#F3E9DC]">
        {showImage && pkg.imageUrl ? (
          <Image
            src={pkg.imageUrl}
            alt={pkg.imageAlt || `${pkg.name} catering presentation`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <ImagePlaceholder label={pkg.name} />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-[#854653] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#FFFFFF]">
          {pkg.categoryName}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold text-[#493B38]">{pkg.name}</h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#493B38]/70">
          {pkg.summary}
        </p>

        <div className="mt-5 space-y-1.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#493B38]/65">Price per person</span>
            <strong className="text-right text-[#854653]">
              {formatPrice(pkg.pricePerPerson, pkg.currency)}
            </strong>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#493B38]/65">Minimum guests</span>
            <strong className="text-right text-[#493B38]">{pkg.minGuests}</strong>
          </div>
        </div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          className="mt-5"
        >
          <Link
            href={`/packages/${pkg.id}`}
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

export function FeaturedPackages() {
  const [packages, setPackages] = useState<FeaturedPackage[]>([]);
  const [state, setState] = useState<LoadState>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadFeatured() {
      setState('loading');
      setError(null);

      try {
        const response = await apiClient.get<FeaturedPackagesResponse>(
          API_ROUTES.FEATURED_PACKAGES,
          { signal: controller.signal },
        );

        if (!active) return;
        setPackages(Array.isArray(response.data.data) ? response.data.data : []);
        setState('ready');
      } catch (caught) {
        if (!active || controller.signal.aborted) return;
        setError(friendlyError(caught));
        setPackages([]);
        setState('error');
      }
    }

    void loadFeatured();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  return (
    <motion.section
      aria-labelledby="featured-packages-heading"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      variants={sectionVariants}
      className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8 lg:py-16"
    >
      <motion.div variants={cardVariants} className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A65D6A]">
            Featured Collection
          </p>
          <h2
            id="featured-packages-heading"
            className="mt-3 text-2xl font-semibold tracking-tight text-[#493B38] sm:text-3xl lg:text-4xl"
          >
            Explore Our Featured Catering Packages
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#493B38]/75 sm:text-base">
            Discover carefully curated catering packages designed to make every
            occasion special.
          </p>
        </div>

        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Link
            href={PUBLIC_ROUTES.PACKAGES}
            className="inline-flex h-10 items-center justify-center rounded-full border border-[#D9B9B0] bg-[#FFFFFF] px-5 text-sm font-semibold text-[#854653] transition-colors hover:bg-[#F3E9DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3E9DC]"
          >
            View All Packages
          </Link>
        </motion.div>
      </motion.div>

      <div className="mt-10 w-full max-w-full">
        {state === 'loading' ? (
          <div
            aria-busy="true"
            aria-label="Loading featured packages"
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {Array.from({ length: 6 }, (_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : null}

        {state === 'error' ? (
          <div className="rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-8 text-center shadow-sm">
            <p className="text-sm font-semibold text-[#854653]">
              Unable to load featured packages
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#493B38]/70">
              {error}
            </p>
            <button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
              className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#A65D6A] px-5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF]"
            >
              <RefreshCw className="size-4" strokeWidth={1.8} aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : null}

        {state === 'ready' && packages.length === 0 ? (
          <div className="rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-8 text-center shadow-sm">
            <p className="text-sm font-semibold text-[#493B38]">
              No featured packages available right now.
            </p>
            <p className="mt-2 text-sm leading-6 text-[#493B38]/70">
              Please check back soon or browse all catering packages.
            </p>
          </div>
        ) : null}

        {state === 'ready' && packages.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        ) : null}
      </div>
    </motion.section>
  );
}
