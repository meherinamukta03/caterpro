'use client';

import { motion } from 'framer-motion';
import { MessageSquareText } from 'lucide-react';

export function ContactHero() {
  return (
    <section
      aria-labelledby="contact-hero-heading"
      className="relative isolate overflow-hidden bg-gradient-to-br from-[#854653] via-[#A65D6A] to-[#854653]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: 'radial-gradient(#F3E9DC 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-28 size-80 rounded-full bg-[#D9B9B0]/30 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="max-w-2xl"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D9B9B0]/50 bg-[#F3E9DC]/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F3E9DC]">
            <MessageSquareText className="size-3.5" strokeWidth={2} aria-hidden="true" />
            Contact Feastify
          </span>
          <h1
            id="contact-hero-heading"
            className="mt-5 text-3xl font-semibold tracking-tight text-[#FFFFFF] sm:text-4xl lg:text-5xl"
          >
            Let&apos;s plan something memorable
          </h1>
          <p className="mt-5 text-sm leading-7 text-[#F3E9DC]/90 sm:text-base">
            Tell us about your event, your guest list, or the menu you have in mind. Our team will
            get back to you with the next steps.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
