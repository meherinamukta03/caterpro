'use client';

import { motion, type Variants } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { PUBLIC_ROUTES } from '@/constants/routes';
import { getFeaturedPackages, getPackageApiErrorMessage } from '@/services/package.service';
import type { PackageSummary } from '@/types/domain';

import { PackageCard, PackageCardSkeleton, packageCardVariants } from './PackageCard';

type LoadState = 'loading' | 'ready' | 'error';

const sectionVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: 'easeOut', staggerChildren: 0.06 },
  },
};

export function FeaturedPackages() {
  const [packages, setPackages] = useState<PackageSummary[]>([]);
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
        const data = await getFeaturedPackages(controller.signal);

        if (!active) return;
        setPackages(data);
        setState('ready');
      } catch (caught) {
        if (!active || controller.signal.aborted) return;
        setError(getPackageApiErrorMessage(caught, 'featured packages'));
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
      <motion.div variants={packageCardVariants} className="flex flex-wrap items-end justify-between gap-6">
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
            Discover carefully curated catering packages designed to make every occasion special.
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
              <PackageCardSkeleton key={index} />
            ))}
          </div>
        ) : null}

        {state === 'error' ? (
          <div className="rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-8 text-center shadow-sm">
            <p className="text-sm font-semibold text-[#854653]">
              Unable to load featured packages
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#493B38]/70">{error}</p>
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
