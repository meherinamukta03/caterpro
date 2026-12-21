'use client';

import { motion } from 'framer-motion';
import { Briefcase, Cake, Heart, TreePalm, Users, type LucideIcon } from 'lucide-react';

import {
  AboutHeading,
  AboutSection,
  aboutGridContainer,
  aboutGridItem,
} from './about-section';

interface Service {
  icon: LucideIcon;
  title: string;
  tag: string;
  description: string;
  tint: string;
}

const SERVICES: Service[] = [
  {
    icon: Heart,
    title: 'Wedding Catering',
    tag: 'Signature',
    description:
      'Multi-course banquet spreads, live counters, and full-service staff for your big day.',
    tint: 'bg-gradient-to-br from-[#D9B9B0] to-[#F3E9DC]',
  },
  {
    icon: Briefcase,
    title: 'Corporate Catering',
    tag: 'Professional',
    description: 'Conferences, office lunches, and product launches served right on schedule.',
    tint: 'bg-gradient-to-br from-[#F3E9DC] to-[#E8D8C6]',
  },
  {
    icon: Cake,
    title: 'Birthday Catering',
    tag: 'Festive',
    description: "From kids' parties to milestone birthdays, menus everyone will love.",
    tint: 'bg-gradient-to-br from-[#E8D8C6] to-[#D9B9B0]',
  },
  {
    icon: TreePalm,
    title: 'Outdoor Event Catering',
    tag: 'Open-air',
    description: 'Garden parties, picnics, and open-air celebrations with weather-ready setups.',
    tint: 'bg-gradient-to-br from-[#F3E9DC] to-[#D9B9B0]',
  },
  {
    icon: Users,
    title: 'Family Gathering Catering',
    tag: 'Homestyle',
    description: 'Reunions and get-togethers with warm, homestyle menus for all ages.',
    tint: 'bg-gradient-to-br from-[#E8D8C6] to-[#F3E9DC]',
  },
];

export function AboutServices() {
  return (
    <AboutSection
      ariaLabelledBy="about-services-heading"
      className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
    >
      <AboutHeading
        titleId="about-services-heading"
        label="What we serve"
        title="Our Services"
        description="Catering for every kind of gathering — intimate or grand, indoor or open air."
      />

      <motion.div
        variants={aboutGridContainer}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.1 }}
        className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        {SERVICES.map((service) => (
          <motion.article
            key={service.title}
            variants={aboutGridItem}
            whileHover={{ y: -6 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="group h-full overflow-hidden rounded-3xl border border-[#E8D8C6] bg-[#FFFFFF] shadow-sm transition-shadow duration-200 hover:border-[#D9B9B0] hover:shadow-lg"
          >
            <div
              className={`relative flex aspect-[16/10] items-center justify-center overflow-hidden ${service.tint}`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-[#FFFFFF]/40"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -left-6 size-28 rounded-full bg-[#A65D6A]/10"
              />
              <span className="relative flex size-16 items-center justify-center rounded-3xl bg-[#FFFFFF]/90 text-[#854653] shadow-sm ring-1 ring-[#FFFFFF] transition-transform duration-300 group-hover:scale-110">
                <service.icon className="size-8" strokeWidth={1.6} aria-hidden="true" />
              </span>
              <span className="absolute left-4 top-4 rounded-full bg-[#FFFFFF]/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#854653] shadow-sm ring-1 ring-[#D9B9B0]">
                {service.tag}
              </span>
            </div>

            <div className="p-6">
              <h3 className="text-base font-semibold text-[#493B38] sm:text-lg">
                {service.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#493B38]/75">{service.description}</p>
            </div>
          </motion.article>
        ))}
      </motion.div>
    </AboutSection>
  );
}
