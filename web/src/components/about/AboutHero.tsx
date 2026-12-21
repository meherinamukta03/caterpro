'use client';

import { motion } from 'framer-motion';
import { ArrowRight, CalendarCheck, Check, ChefHat } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import { HERO_IMAGE_ALT, HERO_IMAGE_URL, isImgBBDirectImageUrl } from '@/constants/images';
import { PUBLIC_ROUTES } from '@/constants/routes';

import { ABOUT_PRIMARY_BUTTON, ABOUT_SECONDARY_BUTTON } from './about-section';

const TRUST_CHIPS = ['Verified partners', 'Transparent pricing', 'Secure payments'] as const;

export function AboutHero() {
  const showImage = isImgBBDirectImageUrl(HERO_IMAGE_URL);

  return (
    <section
      aria-labelledby="about-hero-heading"
      className="relative isolate overflow-hidden bg-gradient-to-br from-[#F3E9DC] via-[#F3E9DC] to-[#E8D8C6]"
    >
      {/* Subtle background: soft blobs + dot pattern. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage: 'radial-gradient(#D9B9B0 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full bg-[#D9B9B0]/50 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 right-0 size-96 rounded-full bg-[#A65D6A]/15 blur-3xl"
      />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-14 lg:px-8 lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="min-w-0"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A65D6A]">
            Feastify catering
          </p>
          <h1
            id="about-hero-heading"
            className="mt-3 text-3xl font-semibold tracking-tight text-[#493B38] sm:text-4xl lg:text-5xl"
          >
            About Feastify
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-[#493B38]/80 sm:text-base">
            Feastify brings hosts and professional catering businesses together in one place.
            Discover curated packages, compare transparent prices, and manage every booking — from
            first enquiry to final invoice — without the back-and-forth.
          </p>

          <ul className="mt-6 flex flex-wrap gap-2.5">
            {TRUST_CHIPS.map((chip) => (
              <li
                key={chip}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E8D8C6] bg-[#FFFFFF]/75 px-3.5 py-1.5 text-xs font-medium text-[#493B38]/85"
              >
                <Check className="size-3.5 shrink-0 text-[#A65D6A]" strokeWidth={2.4} aria-hidden="true" />
                {chip}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={PUBLIC_ROUTES.PACKAGES} className={ABOUT_PRIMARY_BUTTON}>
              Explore packages
              <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
            </Link>
            <Link href={PUBLIC_ROUTES.CONTACT} className={ABOUT_SECONDARY_BUTTON}>
              Plan an event
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut', delay: 0.1 }}
          className="relative min-w-0"
        >
          <div className="relative isolate aspect-[4/5] w-full overflow-hidden rounded-3xl border border-[#E8D8C6] bg-[#F3E9DC] shadow-lg sm:aspect-[16/10] lg:aspect-[4/3]">
            {showImage ? (
              <Image
                src={HERO_IMAGE_URL}
                alt={HERO_IMAGE_ALT}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            ) : (
              <div
                role="img"
                aria-label="About Feastify placeholder. Add an ImgBB Direct Image URL to display the catering photo."
                className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#F3E9DC] via-[#E8D8C6] to-[#D9B9B0] px-6 text-center"
              >
                <span className="flex size-14 items-center justify-center rounded-2xl bg-[#854653] text-[#FFFFFF] shadow-sm">
                  <ChefHat className="size-7" strokeWidth={1.6} aria-hidden="true" />
                </span>
                <p className="mt-4 text-sm font-semibold text-[#493B38]">Image placeholder</p>
              </div>
            )}
          </div>

          <div className="absolute -bottom-6 left-4 right-4 rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] px-4 py-3 shadow-lg sm:left-6 sm:right-auto sm:max-w-xs">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#854653] text-[#FFFFFF]">
                <CalendarCheck className="size-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#493B38]">
                  Discover, book &amp; manage in one place
                </p>
                <p className="mt-0.5 text-xs text-[#493B38]/65">From first enquiry to final invoice</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
