'use client';

import { motion } from 'framer-motion';
import { CalendarCheck, PartyPopper, Search } from 'lucide-react';

import {
  AboutHeading,
  AboutSection,
  aboutGridContainer,
  aboutGridItem,
} from './about-section';

const STORY_STEPS = [
  {
    icon: Search,
    title: 'Discover',
    description: 'Browse verified catering packages by category, price, and guest count.',
  },
  {
    icon: CalendarCheck,
    title: 'Book',
    description: 'Reserve a package and share your event details in minutes.',
  },
  {
    icon: PartyPopper,
    title: 'Manage',
    description: 'Follow every booking and payment from one simple dashboard.',
  },
] as const;

export function AboutStory() {
  return (
    <AboutSection
      ariaLabelledBy="about-story-heading"
      className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
    >
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="min-w-0">
          <AboutHeading
            titleId="about-story-heading"
            label="Our story"
            title="One platform for every celebration"
          />

          <div className="mt-5 space-y-4 text-sm leading-7 text-[#493B38]/80 sm:text-base">
            <p>
              Feastify was built for hosts who want great food without the guesswork. Planning an
              event already means juggling guest lists, venues, and timelines — finding the right
              caterer shouldn&apos;t also mean weeks of phone calls and scattered quotes.
            </p>
            <p>
              That&apos;s why we connect customers directly with professional catering businesses.
              Every partner showcases real packages, menus, per-person pricing, and guest capacity,
              so you can compare options side by side and shortlist with confidence.
            </p>
            <p>
              Once you book, everything stays in one place. Track booking status, guest details, and
              payments through a single dashboard — no spreadsheets, no follow-up calls, and no
              details lost in message threads.
            </p>
          </div>
        </div>

        <motion.div
          variants={aboutGridContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          className="relative isolate min-w-0 overflow-hidden rounded-3xl border border-[#E8D8C6] bg-[#FFFFFF] p-6 shadow-sm sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-[#F3E9DC]"
          />

          <div className="relative">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A65D6A]">
              The Feastify way
            </p>
            <h3 className="mt-2.5 text-xl font-semibold tracking-tight text-[#493B38] sm:text-2xl">
              From search to celebration
            </h3>
          </div>

          <ol className="relative mt-7 space-y-6">
            {STORY_STEPS.map((step, index) => (
              <motion.li key={step.title} variants={aboutGridItem} className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#A65D6A] to-[#854653] text-[#FFFFFF] shadow-sm">
                  <step.icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-base font-semibold text-[#493B38]">
                    {step.title}
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#A65D6A]">
                      Step {index + 1}
                    </span>
                  </p>
                  <p className="mt-1 text-sm leading-6 text-[#493B38]/75">{step.description}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </motion.div>
      </div>
    </AboutSection>
  );
}
