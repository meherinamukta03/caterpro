import { ChefHat } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

import {
  HERO_IMAGE_ALT,
  HERO_IMAGE_URL,
  isConfiguredImageUrl,
} from '@/constants/images';
import { PUBLIC_ROUTES } from '@/constants/routes';

const IMAGE_CONTAINER =
  'relative isolate aspect-[4/5] w-full max-w-full overflow-hidden rounded-3xl border border-[#E8D8C6] bg-[#F3E9DC] shadow-lg sm:aspect-[16/10] lg:aspect-[16/9]';

const PRIMARY_BUTTON =
  'inline-flex items-center justify-center rounded-full bg-[#A65D6A] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3E9DC]';

const SECONDARY_BUTTON =
  'inline-flex items-center justify-center rounded-full border border-[#D9B9B0] bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#854653] transition-colors hover:bg-[#F3E9DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3E9DC]';

export function HeroBanner() {
  const showImage = isConfiguredImageUrl(HERO_IMAGE_URL);

  return (
    <section
      aria-labelledby="hero-heading"
      className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
    >
      <div className="grid w-full max-w-full items-center gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A65D6A]">
            Feastify catering
          </p>
          <h1
            id="hero-heading"
            className="mt-3 text-3xl font-semibold tracking-tight text-[#493B38] sm:text-4xl lg:text-5xl"
          >
            Celebrations served beautifully.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[#493B38]/80 sm:text-base">
            Discover catering packages, plan an event, and manage the full
            booking journey from one place.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={PUBLIC_ROUTES.PACKAGES} className={PRIMARY_BUTTON}>
              Explore packages
            </Link>
            <Link href={PUBLIC_ROUTES.CONTACT} className={SECONDARY_BUTTON}>
              Plan an event
            </Link>
          </div>
        </div>

        <div className={IMAGE_CONTAINER}>
          {showImage ? (
            <Image
              src={HERO_IMAGE_URL}
              alt={HERO_IMAGE_ALT}
              fill
              priority
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 640px"
              className="object-cover"
            />
          ) : (
            <div
              role="img"
              aria-label="Hero banner placeholder. Add an ImgBB Direct Image URL to display the catering photo."
              className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[#F3E9DC] via-[#E8D8C6] to-[#D9B9B0] px-6 text-center"
            >
              <span className="flex size-14 items-center justify-center rounded-2xl bg-[#854653] text-[#FFFFFF] shadow-sm">
                <ChefHat className="size-7" strokeWidth={1.6} aria-hidden="true" />
              </span>
              <p className="mt-4 text-sm font-semibold text-[#493B38]">
                Hero banner placeholder
              </p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-[#493B38]/75">
                Replace{' '}
                <code className="rounded bg-[#FFFFFF]/70 px-1 py-0.5">
                  HERO_IMAGE_URL
                </code>{' '}
                with your ImgBB Direct Image URL.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
