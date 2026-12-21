'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

import { PUBLIC_ROUTES } from '@/constants/routes';

import { AboutSection } from './about-section';

export function AboutCta() {
  return (
    <AboutSection
      ariaLabelledBy="about-cta-heading"
      className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24"
    >
      <div className="relative isolate overflow-hidden rounded-3xl bg-[#854653] px-6 py-14 text-center shadow-lg sm:px-10 lg:py-16">
        {/* Subtle background design. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 size-64 rounded-full bg-[#A65D6A]/50 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -right-12 size-72 rounded-full bg-[#D9B9B0]/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(#F3E9DC 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />

        <div className="relative mx-auto max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D9B9B0]">
            Start planning
          </p>
          <h2
            id="about-cta-heading"
            className="mt-3 text-2xl font-semibold tracking-tight text-[#FFFFFF] sm:text-3xl lg:text-4xl"
          >
            Your next celebration starts here.
          </h2>
          <p className="mt-4 text-sm leading-7 text-[#F3E9DC]/85 sm:text-base">
            Browse curated catering packages, compare transparent per-person prices, and book the
            perfect fit for your guest list.
          </p>

          <div className="mt-8 flex justify-center">
            <Link
              href={PUBLIC_ROUTES.PACKAGES}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FFFFFF] px-7 py-3 text-sm font-semibold text-[#854653] transition-colors hover:bg-[#F3E9DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#854653]"
            >
              Explore Packages
              <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </AboutSection>
  );
}
