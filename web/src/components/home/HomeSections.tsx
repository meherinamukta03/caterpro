'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck2,
  ChefHat,
  CreditCard,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { AUTH_ROUTES, PUBLIC_ROUTES } from '@/constants/routes';
import { getPublicCategories } from '@/services/package.service';
import type { PublicCategory } from '@/types/domain';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Explore Packages & Menus',
    description:
      'Browse approved catering packages, filter by category, guest count, and price, and inspect full menu items.',
    icon: UtensilsCrossed,
  },
  {
    step: '02',
    title: 'Submit Your Event Request',
    description:
      'Choose your event date, venue, and guest count. The catering manager reviews and confirms your booking.',
    icon: CalendarCheck2,
  },
  {
    step: '03',
    title: 'Track Progress & Pay After Completion',
    description:
      'Follow live event milestones from preparation to completion, then pay securely in full via Stripe.',
    icon: CreditCard,
  },
] as const;

const WHY_CHOOSE = [
  {
    title: 'Verified Catering Partners',
    description: 'Every manager and catering package is reviewed by platform administrators before going live.',
    icon: ShieldCheck,
  },
  {
    title: 'Transparent Per-Person Pricing',
    description: 'No hidden fees, negotiations, or surprise markups — totals are calculated directly from package rates.',
    icon: Sparkles,
  },
  {
    title: 'End-to-End Event Tracking',
    description: 'Stay informed across every milestone: Confirmed, Preparation, In Progress, and Completed.',
    icon: CalendarCheck2,
  },
  {
    title: 'AI Catering Guidance',
    description: 'Use CaterPro Assistant to get real package recommendations tailored to your guest count and budget.',
    icon: ChefHat,
  },
] as const;

export function HomeSections() {
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    getPublicCategories(controller.signal)
      .then((rows) => setCategories(rows.slice(0, 6)))
      .catch(() => setCategories([]))
      .finally(() => setLoadingCategories(false));
    return () => controller.abort();
  }, []);

  return (
    <>
      {/* Popular Categories */}
      <motion.section
        aria-labelledby="popular-categories-heading"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A65D6A]">
              Occasions
            </p>
            <h2
              id="popular-categories-heading"
              className="mt-2.5 text-2xl font-semibold tracking-tight text-[#493B38] sm:text-3xl"
            >
              Popular Catering Categories
            </h2>
          </div>
          <Link
            href={PUBLIC_ROUTES.PACKAGES}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#854653] hover:text-[#A65D6A]"
          >
            Browse all services <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {loadingCategories ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="h-28 animate-pulse rounded-2xl border border-[#E8D8C6] bg-white p-5" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-[#E8D8C6] bg-white p-6 text-sm text-[#493B38]/70">
            Categories will appear here as soon as they are published.
          </p>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`${PUBLIC_ROUTES.PACKAGES}?category=${encodeURIComponent(cat.slug)}`}
                className="group rounded-2xl border border-[#E8D8C6] bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#D9B9B0] hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-semibold text-[#493B38] group-hover:text-[#854653]">
                    {cat.name}
                  </h3>
                  <ArrowRight className="size-4 shrink-0 text-[#A65D6A] transition-transform group-hover:translate-x-0.5" />
                </div>
                <p className="mt-2 text-xs text-[#493B38]/65">
                  Explore {cat.name.toLowerCase()} packages
                </p>
              </Link>
            ))}
          </div>
        )}
      </motion.section>

      {/* How CaterPro Works */}
      <motion.section
        aria-labelledby="how-it-works-heading"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="border-y border-[#E8D8C6] bg-[#FFFFFF]/70"
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A65D6A]">
              Simple Workflow
            </p>
            <h2
              id="how-it-works-heading"
              className="mt-2.5 text-2xl font-semibold tracking-tight text-[#493B38] sm:text-3xl"
            >
              How CaterPro Works
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map(({ step, title, description, icon: Icon }) => (
              <article
                key={step}
                className="rounded-2xl border border-[#E8D8C6] bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#854653]">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold tracking-widest text-[#A65D6A]">{step}</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#493B38]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#493B38]/75">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Why Choose CaterPro */}
      <motion.section
        aria-labelledby="why-choose-heading"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A65D6A]">
            The Feastify Standard
          </p>
          <h2
            id="why-choose-heading"
            className="mt-2.5 text-2xl font-semibold tracking-tight text-[#493B38] sm:text-3xl"
          >
            Why Choose CaterPro
          </h2>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_CHOOSE.map(({ title, description, icon: Icon }) => (
            <article
              key={title}
              className="rounded-2xl border border-[#E8D8C6] bg-white p-5 shadow-sm"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#854653]">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-[#493B38]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#493B38]/75">{description}</p>
            </article>
          ))}
        </div>
      </motion.section>

      {/* Become a Catering Partner CTA */}
      <motion.section
        aria-labelledby="partner-cta-heading"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-[#D9B9B0] bg-[#854653] p-8 text-white shadow-md md:flex-row md:items-center md:p-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#D9B9B0]">
              For Catering Businesses
            </p>
            <h2 id="partner-cta-heading" className="mt-2 text-2xl font-semibold sm:text-3xl">
              Become a Catering Partner
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#F3E9DC]/85">
              Showcase your packages, manage event schedules, and receive verified Stripe payouts once events are completed.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href={PUBLIC_ROUTES.CONTACT}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#854653] transition-colors hover:bg-[#F3E9DC]"
            >
              Partner With Us <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href={AUTH_ROUTES.REGISTER}
              className="inline-flex items-center justify-center rounded-full border border-[#D9B9B0] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A65D6A]"
            >
              Create Account
            </Link>
          </div>
        </div>
      </motion.section>
    </>
  );
}
