'use client';

import { motion } from 'framer-motion';
import { Target, Telescope } from 'lucide-react';

import {
  AboutHeading,
  AboutSection,
  aboutGridContainer,
  aboutGridItem,
} from './about-section';

export function AboutMissionVision() {
  return (
    <AboutSection
      ariaLabelledBy="about-mission-vision-heading"
      className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
    >
      <AboutHeading
        titleId="about-mission-vision-heading"
        label="What drives us"
        title="Our Mission & Vision"
        align="center"
      />

      <motion.div
        variants={aboutGridContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="mt-10 grid gap-6 lg:grid-cols-2"
      >
        <motion.article
          variants={aboutGridItem}
          whileHover={{ y: -4 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          className="relative isolate h-full overflow-hidden rounded-3xl border border-[#E8D8C6] bg-[#FFFFFF] p-7 shadow-sm transition-shadow duration-200 hover:shadow-lg sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-[#F3E9DC]"
          />
          <span className="relative flex size-14 items-center justify-center rounded-2xl bg-[#F3E9DC] text-[#854653]">
            <Target className="size-6" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <h3 className="relative mt-5 text-xl font-semibold tracking-tight text-[#493B38] sm:text-2xl">
            Our Mission
          </h3>
          <p className="relative mt-3 text-sm leading-7 text-[#493B38]/80 sm:text-base">
            To make professional catering effortless for every host — giving people the tools to
            discover trusted catering businesses, book with confidence, and manage the entire journey
            from one platform.
          </p>
        </motion.article>

        <motion.article
          variants={aboutGridItem}
          whileHover={{ y: -4 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          className="relative isolate h-full overflow-hidden rounded-3xl bg-[#854653] p-7 shadow-sm transition-shadow duration-200 hover:shadow-lg sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-14 -right-10 size-44 rounded-full bg-[#A65D6A]/60"
          />
          <span className="relative flex size-14 items-center justify-center rounded-2xl bg-[#FFFFFF]/15 text-[#FFFFFF] ring-1 ring-[#FFFFFF]/25">
            <Telescope className="size-6" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <h3 className="relative mt-5 text-xl font-semibold tracking-tight text-[#FFFFFF] sm:text-2xl">
            Our Vision
          </h3>
          <p className="relative mt-3 text-sm leading-7 text-[#F3E9DC]/85 sm:text-base">
            To become the platform behind every memorable celebration — setting the standard for
            transparent pricing, verified partners, and booking experiences that hosts and caterers
            alike can rely on.
          </p>
        </motion.article>
      </motion.div>
    </AboutSection>
  );
}
