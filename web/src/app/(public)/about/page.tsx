import type { Metadata } from 'next';

import {
  AboutBenefits,
  AboutCta,
  AboutHero,
  AboutMissionVision,
  AboutServices,
  AboutStory,
} from '@/components/about';

export const metadata: Metadata = {
  title: 'About',
  description:
    'Learn about Feastify — the platform connecting hosts with professional catering businesses through verified partners, transparent pricing, and easy booking management.',
};

export default function AboutPage() {
  return (
    <main className="min-w-0">
      <AboutHero />
      <AboutStory />
      <AboutMissionVision />
      <AboutBenefits />
      <AboutServices />
      <AboutCta />
    </main>
  );
}
