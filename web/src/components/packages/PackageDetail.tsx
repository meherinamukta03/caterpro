'use client';

import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  Home,
  Tag,
  Timer,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';

import { BOOKING_ROUTES, PUBLIC_ROUTES } from '@/constants/routes';
import { ROLE_DASHBOARD_HOME, ROLES, type Role } from '@/constants/roles';
import { useSession } from '@/lib/auth-client';
import { formatPackagePrice } from '@/utils/format';

import { BusinessInfoCard } from './BusinessInfoCard';
import { PackageGallery } from './PackageGallery';
import { PackageMenuGrid } from './PackageMenuGrid';
import type { PackageDetailData } from './package-detail.types';

const PRIMARY_BUTTON =
  'inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#A65D6A] px-7 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3E9DC] sm:w-auto';

function SectionHeading({ label, title, id }: { label: string; title: string; id: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A65D6A]">{label}</p>
      <h2
        id={id}
        className="mt-2.5 text-2xl font-semibold tracking-tight text-[#493B38] sm:text-3xl"
      >
        {title}
      </h2>
    </div>
  );
}

function SectionShell({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.section>
  );
}

function QuickMeta({ icon: Icon, label }: { icon: typeof Clock; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8D8C6] bg-[#F3E9DC]/60 px-3 py-1.5 text-xs font-medium text-[#493B38]/85">
      <Icon className="size-3.5 shrink-0 text-[#A65D6A]" strokeWidth={1.8} aria-hidden="true" />
      {label}
    </span>
  );
}

export function PackageDetail({ pkg }: { pkg: PackageDetailData }) {
  const { additionalInfo, business } = pkg;
  const { data: session } = useSession();
  const rawRole = (session?.user as { role?: unknown } | undefined)?.role;
  const role: Role | null = ROLES.find((candidate) => candidate === rawRole) ?? null;
  const isRestrictedFromBooking = role === 'ADMIN' || role === 'MANAGER';

  return (
    <main className="mx-auto w-full max-w-7xl overflow-x-clip px-4 pb-16 pt-8 sm:px-6 sm:pt-10 lg:px-8 lg:pb-20">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
        <Link
          href={PUBLIC_ROUTES.HOME}
          className="inline-flex items-center gap-1 rounded font-medium text-[#854653] transition-colors hover:text-[#A65D6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0]"
        >
          <Home className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
          Home
        </Link>
        <ChevronRight className="size-3.5 text-[#493B38]/40" aria-hidden="true" />
        <Link
          href={PUBLIC_ROUTES.PACKAGES}
          className="rounded font-medium text-[#854653] transition-colors hover:text-[#A65D6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0]"
        >
          Catering Packages
        </Link>
        <ChevronRight className="size-3.5 text-[#493B38]/40" aria-hidden="true" />
        <span aria-current="page" className="truncate font-medium text-[#493B38]/75">
          {pkg.name}
        </span>
      </nav>

      {/* Hero */}
      <section
        aria-labelledby="package-title"
        className="mt-6 grid w-full max-w-full items-start gap-8 lg:grid-cols-2 lg:gap-12"
      >
        <PackageGallery images={pkg.images} name={pkg.name} />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut', delay: 0.05 }}
          className="min-w-0"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#854653] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#FFFFFF] shadow-sm">
              {pkg.categoryName}
            </span>
            {pkg.isFeatured ? (
              <span className="inline-flex items-center rounded-full bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#854653] shadow-sm ring-1 ring-[#D9B9B0]">
                Featured
              </span>
            ) : null}
          </div>

          <h1
            id="package-title"
            className="mt-4 text-3xl font-semibold tracking-tight text-[#493B38] sm:text-4xl lg:text-[2.6rem] lg:leading-[1.15]"
          >
            {pkg.name}
          </h1>

          <p className="mt-4 text-sm leading-7 text-[#493B38]/80 sm:text-base">{pkg.summary}</p>

          {/* Price + capacity */}
          <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-4 rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-5 shadow-sm">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-[#493B38]/55">
                Price per person
              </p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-[#854653] sm:text-4xl">
                {formatPackagePrice(pkg.pricePerPerson, pkg.currency)}
              </p>
            </div>

            <div className="min-w-0 border-l border-[#E8D8C6] pl-5">
              <p className="text-xs font-medium uppercase tracking-wide text-[#493B38]/55">
                Minimum guests
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-lg font-semibold text-[#493B38]">
                <Users className="size-4 text-[#A65D6A]" strokeWidth={1.8} aria-hidden="true" />
                {pkg.minGuests}
              </p>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-[#493B38]/55">
                Capacity
              </p>
              <p className="mt-1 text-lg font-semibold text-[#493B38]">
                up to {pkg.maxGuests}
              </p>
            </div>
          </div>

          {/* Quick additional info */}
          <div className="mt-5 flex flex-wrap gap-2.5">
            <QuickMeta icon={Clock} label={additionalInfo.leadTime} />
            <QuickMeta icon={Timer} label={additionalInfo.serviceDuration} />
            <QuickMeta icon={Users} label={`${pkg.minGuests}–${pkg.maxGuests} guests`} />
          </div>

          {/* Booking action */}
          <div className="mt-7">
            {isRestrictedFromBooking ? (
              <div className="rounded-2xl border border-[#E8D8C6] bg-[#FAF7F3] p-4 text-sm text-[#493B38]">
                <p className="font-semibold text-[#854653]">
                  {role === 'ADMIN'
                    ? 'Admin accounts cannot book catering events.'
                    : 'Manager accounts cannot submit customer bookings.'}
                </p>
                <p className="mt-1 text-xs leading-5 text-[#493B38]/75">
                  Only customer accounts can submit booking requests.{' '}
                  <Link href={ROLE_DASHBOARD_HOME[role]} className="font-semibold text-[#854653] underline">
                    Return to your dashboard
                  </Link>
                </p>
              </div>
            ) : (
              <>
                <Link
                  href={`${BOOKING_ROUTES.NEW}?packageId=${encodeURIComponent(pkg.id)}`}
                  className={PRIMARY_BUTTON}
                >
                  Book This Package
                  <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
                </Link>
                <p className="mt-3 text-xs leading-5 text-[#493B38]/60">
                  Review the full booking details on the next step.
                </p>
              </>
            )}
          </div>
        </motion.div>
      </section>

      {/* Description + Additional information */}
      <div className="mt-14 grid w-full max-w-full gap-8 lg:grid-cols-3">
        <SectionShell className="min-w-0 lg:col-span-2">
          <article className="h-full rounded-3xl border border-[#E8D8C6] bg-[#FFFFFF] p-6 shadow-sm sm:p-8">
            <SectionHeading
              id="package-description"
              label="About this package"
              title="Package Description"
            />
            <p
              aria-labelledby="package-description"
              className="mt-5 text-sm leading-7 text-[#493B38]/80 sm:text-base"
            >
              {pkg.description}
            </p>

            {additionalInfo.tags.length > 0 ? (
              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#E8D8C6]/80 pt-5">
                <Tag className="size-4 text-[#A65D6A]" strokeWidth={1.8} aria-hidden="true" />
                {additionalInfo.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-[#D9B9B0] bg-[#F3E9DC] px-3 py-1 text-xs font-medium text-[#493B38]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </article>
        </SectionShell>

        <SectionShell className="min-w-0">
          <aside className="h-full rounded-3xl border border-[#E8D8C6] bg-[#FFFFFF] p-6 shadow-sm sm:p-7">
            <SectionHeading
              id="additional-info"
              label="Good to know"
              title="Additional Information"
            />

            <dl className="mt-5 space-y-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#854653]">
                  <Clock className="size-4" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium uppercase tracking-wide text-[#493B38]/55">
                    Lead time
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#493B38]">
                    {additionalInfo.leadTime}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#854653]">
                  <Timer className="size-4" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium uppercase tracking-wide text-[#493B38]/55">
                    Service duration
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium text-[#493B38]">
                    {additionalInfo.serviceDuration}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="mt-5 border-t border-[#E8D8C6]/80 pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#493B38]/70">
                Service areas
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {additionalInfo.serviceAreas.map((area) => (
                  <span
                    key={area}
                    className="rounded-full border border-[#D9B9B0] bg-[#F3E9DC] px-3 py-1 text-xs font-medium text-[#493B38]"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 border-t border-[#E8D8C6]/80 pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#854653]">
                Included
              </h3>
              <ul className="mt-2.5 space-y-2">
                {additionalInfo.inclusions.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-[#493B38]/80">
                    <Check
                      className="mt-0.5 size-4 shrink-0 text-[#A65D6A]"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 border-t border-[#E8D8C6]/80 pt-5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#493B38]/70">
                Not included
              </h3>
              <ul className="mt-2.5 space-y-2">
                {additionalInfo.exclusions.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-[#493B38]/65">
                    <X
                      className="mt-0.5 size-4 shrink-0 text-[#854653]"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </SectionShell>
      </div>

      {/* Included menu items */}
      <SectionShell className="mt-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            id="menu-heading"
            label="What's on the menu"
            title="Included Menu Items"
          />
          <p className="text-sm text-[#493B38]/65">
            {pkg.menuItems.length} {pkg.menuItems.length === 1 ? 'item' : 'items'} included
          </p>
        </div>

        <div className="mt-7">
          <PackageMenuGrid items={pkg.menuItems} />
        </div>
      </SectionShell>

      {/* Catering business information */}
      <SectionShell className="mt-14">
        <SectionHeading
          id="business-heading"
          label="Who's cooking"
          title="Catering Business Information"
        />
        <div className="mt-7">
          <BusinessInfoCard business={business} />
        </div>
      </SectionShell>
    </main>
  );
}
