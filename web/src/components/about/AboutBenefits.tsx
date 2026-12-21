'use client';

import { motion } from 'framer-motion';
import {
  BadgeCheck,
  CalendarCheck,
  LayoutGrid,
  Receipt,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

import {
  AboutHeading,
  AboutSection,
  aboutGridContainer,
  aboutGridItem,
} from './about-section';

interface Benefit {
  icon: LucideIcon;
  title: string;
  description: string;
}

const BENEFITS: Benefit[] = [
  {
    icon: BadgeCheck,
    title: 'Verified Catering Partners',
    description: 'Every catering business is reviewed before it joins the platform.',
  },
  {
    icon: LayoutGrid,
    title: 'Flexible Catering Packages',
    description: 'Options for intimate dinners, corporate lunches, and grand weddings alike.',
  },
  {
    icon: Receipt,
    title: 'Transparent Pricing',
    description: 'Clear per-person prices with no hidden charges or surprises.',
  },
  {
    icon: CalendarCheck,
    title: 'Easy Booking Management',
    description: 'Track every booking, status, and detail from a single dashboard.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Online Payments',
    description: 'Protected payment processing for every confirmed booking.',
  },
];

export function AboutBenefits() {
  return (
    <AboutSection
      ariaLabelledBy="about-benefits-heading"
      className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
    >
      <AboutHeading
        titleId="about-benefits-heading"
        label="Why Feastify"
        title="Why Choose Feastify?"
        description="Everything you need to go from browsing catering options to a confirmed, well-managed booking."
      />

      <motion.div
        variants={aboutGridContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {BENEFITS.map((benefit) => (
          <motion.article
            key={benefit.title}
            variants={aboutGridItem}
            whileHover={{ y: -4 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="group h-full rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-6 shadow-sm transition-shadow duration-200 hover:border-[#D9B9B0] hover:shadow-md"
          >
            <span className="flex size-11 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#854653] transition-colors duration-200 group-hover:bg-[#854653] group-hover:text-[#FFFFFF]">
              <benefit.icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base font-semibold text-[#493B38] sm:text-lg">
              {benefit.title}
            </h3>
            <p className="mt-2 text-sm leading-6 text-[#493B38]/75">{benefit.description}</p>
          </motion.article>
        ))}
      </motion.div>
    </AboutSection>
  );
}
