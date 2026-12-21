'use client';

import { motion, type Variants } from 'framer-motion';
import type { ReactNode } from 'react';

/** Shared entrance animation for a whole section. */
export const aboutSectionVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: 'easeOut' } },
};

/** Shared staggered reveal for grids of cards. */
export const aboutGridContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

export const aboutGridItem: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
};

interface AboutSectionProps {
  children: ReactNode;
  className?: string;
  ariaLabelledBy?: string;
}

export function AboutSection({ children, className = '', ariaLabelledBy }: AboutSectionProps) {
  return (
    <motion.section
      aria-labelledby={ariaLabelledBy}
      variants={aboutSectionVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.15 }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

interface AboutHeadingProps {
  label: string;
  title: string;
  titleId: string;
  description?: string;
  align?: 'left' | 'center';
  /** Use light text on dark burgundy backgrounds. */
  invert?: boolean;
}

export function AboutHeading({
  label,
  title,
  titleId,
  description,
  align = 'left',
  invert = false,
}: AboutHeadingProps) {
  const centered = align === 'center';

  return (
    <div className={`min-w-0 ${centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}`}>
      <p
        className={`text-xs font-semibold uppercase tracking-[0.22em] ${
          invert ? 'text-[#D9B9B0]' : 'text-[#A65D6A]'
        }`}
      >
        {label}
      </p>
      <h2
        id={titleId}
        className={`mt-3 text-2xl font-semibold tracking-tight sm:text-3xl lg:text-4xl ${
          invert ? 'text-[#FFFFFF]' : 'text-[#493B38]'
        }`}
      >
        {title}
      </h2>
      {description ? (
        <p
          className={`mt-4 text-sm leading-7 sm:text-base ${
            invert ? 'text-[#F3E9DC]/85' : 'text-[#493B38]/80'
          }`}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}

export const ABOUT_PRIMARY_BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-full bg-[#A65D6A] px-6 py-3 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3E9DC]';

export const ABOUT_SECONDARY_BUTTON =
  'inline-flex items-center justify-center gap-2 rounded-full border border-[#D9B9B0] bg-[#FFFFFF] px-6 py-3 text-sm font-semibold text-[#854653] transition-colors hover:bg-[#F3E9DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3E9DC]';
