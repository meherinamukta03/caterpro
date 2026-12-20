import {
  ChefHat,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import Link from 'next/link';
import type { ComponentType } from 'react';

import { PUBLIC_ROUTES } from '@/constants/routes';

import { NewsletterForm } from './NewsletterForm';

const QUICK_LINKS = [
  { label: 'Home', href: PUBLIC_ROUTES.HOME },
  { label: 'About Us', href: PUBLIC_ROUTES.ABOUT },
  { label: 'Catering Services', href: PUBLIC_ROUTES.PACKAGES },
  { label: 'Contact Us', href: PUBLIC_ROUTES.CONTACT },
] as const;

const SUPPORT_LINKS = [{ label: 'Contact Us', href: PUBLIC_ROUTES.CONTACT }] as const;

type SocialIcon = ComponentType<{ className?: string }>;

function XLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const SOCIAL_PLACEHOLDERS: ReadonlyArray<{ label: string; Icon: SocialIcon }> = [
  { label: 'Facebook', Icon: Facebook },
  { label: 'Instagram', Icon: Instagram },
  { label: 'LinkedIn', Icon: Linkedin },
  { label: 'X', Icon: XLogo },
];

const LINK_BASE =
  'inline-block rounded text-[#F3E9DC]/80 transition-colors hover:text-[#FFFFFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#854653]';

const HEADING =
  'text-sm font-semibold uppercase tracking-[0.16em] text-[#FFFFFF]';

export function Footer() {
  return (
    <footer className="w-full overflow-hidden border-t border-[#E8D8C6] bg-[#854653] text-[#F3E9DC]">
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid w-full max-w-full grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <section className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#A65D6A] text-[#FFFFFF] ring-1 ring-[#D9B9B0]/30">
                <ChefHat className="size-5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-lg font-semibold text-[#FFFFFF]">
                  Feastify
                </span>
                <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.22em] text-[#D9B9B0]">
                  Catering
                </span>
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-6 text-[#F3E9DC]/80">
              Making every celebration memorable with delicious food, trusted
              catering partners, and effortless event booking.
            </p>
          </section>

          <nav aria-label="Quick links" className="min-w-0">
            <h2 className={HEADING}>Quick Links</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={LINK_BASE}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Customer support" className="min-w-0">
            <h2 className={HEADING}>Customer Support</h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {SUPPORT_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={LINK_BASE}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-5 text-[#F3E9DC]/60">
              More support pages will be added when available.
            </p>
          </nav>

          <section className="min-w-0">
            <h2 className={HEADING}>Contact Information</h2>
            <ul className="mt-4 space-y-3 text-sm text-[#F3E9DC]/80">
              <li className="flex items-start gap-2.5">
                <Mail
                  className="mt-0.5 size-4 shrink-0 text-[#D9B9B0]"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">hello@feastify.example</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone
                  className="mt-0.5 size-4 shrink-0 text-[#D9B9B0]"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">+00 000 000 0000</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-[#D9B9B0]"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">Business address to be added</span>
              </li>
            </ul>
            <p className="mt-3 text-xs leading-5 text-[#F3E9DC]/60">
              Contact details shown are placeholders.
            </p>
          </section>
        </div>

        <div className="mt-10 border-t border-[#D9B9B0]/30 pt-8">
          <div className="grid w-full max-w-full gap-8 md:grid-cols-2 md:items-end">
            <section className="min-w-0">
              <h2 className={HEADING}>Newsletter</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-[#F3E9DC]/80">
                Get updates on menus, packages, and catering tips.
              </p>
              <div className="mt-4">
                <NewsletterForm />
              </div>
            </section>

            <section className="min-w-0 md:justify-self-end">
              <h2 className={HEADING}>Follow Feastify</h2>
              <ul className="mt-4 flex flex-wrap items-center gap-2.5">
                {SOCIAL_PLACEHOLDERS.map(({ label, Icon }) => (
                  <li key={label}>
                    <span
                      role="img"
                      aria-label={`${label} — link not configured`}
                      title={`${label} — link not configured`}
                      className="flex size-10 items-center justify-center rounded-full border border-[#D9B9B0]/40 bg-[#F3E9DC]/10 text-[#F3E9DC] transition-colors hover:border-[#D9B9B0] hover:bg-[#A65D6A]"
                    >
                      <Icon className="size-4" />
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs leading-5 text-[#F3E9DC]/60">
                Social profiles are not configured yet.
              </p>
            </section>
          </div>
        </div>
      </div>

      <div className="border-t border-[#D9B9B0]/30">
        <div className="mx-auto w-full max-w-7xl px-4 py-5 text-center text-xs text-[#F3E9DC]/75 sm:px-6 lg:px-8">
          © 2026 Feastify. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
