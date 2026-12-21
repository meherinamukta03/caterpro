'use client';

import { motion } from 'framer-motion';
import { Building2, Mail, MapPin, Phone, User } from 'lucide-react';
import Image from 'next/image';

import { isImgBBDirectImageUrl } from '@/constants/images';

import { PackageImagePlaceholder } from './PackageCard';
import type { CateringBusiness } from './package-detail.types';

interface BusinessInfoCardProps {
  business: CateringBusiness;
}

const CONTACT_ROWS = [
  { key: 'phone', icon: Phone, label: 'Phone' },
  { key: 'email', icon: Mail, label: 'Email' },
  { key: 'address', icon: MapPin, label: 'Address' },
] as const;

export function BusinessInfoCard({ business }: BusinessInfoCardProps) {
  const showImage = Boolean(business.imageUrl && isImgBBDirectImageUrl(business.imageUrl));

  const contactValues: Record<(typeof CONTACT_ROWS)[number]['key'], string> = {
    phone: business.phone,
    email: business.email,
    address: business.address,
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-3xl border border-[#E8D8C6] bg-[#FFFFFF] shadow-sm transition-shadow duration-200 hover:shadow-lg lg:flex-row"
    >
      <div className="relative aspect-[16/9] w-full max-w-full shrink-0 overflow-hidden bg-[#F3E9DC] lg:aspect-square lg:w-72 lg:border-r lg:border-[#E8D8C6] xl:w-80">
        {showImage && business.imageUrl ? (
          <Image
            src={business.imageUrl}
            alt={business.imageAlt || `${business.businessName} catering team`}
            fill
            sizes="(max-width: 1024px) 100vw, 320px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <PackageImagePlaceholder label={business.businessName} />
        )}

        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#FFFFFF]/95 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#854653] shadow-sm ring-1 ring-[#D9B9B0]">
          <Building2 className="size-3.5" strokeWidth={2} aria-hidden="true" />
          Catering Business
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-5 p-6 sm:p-8">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold text-[#493B38] sm:text-2xl">
            {business.businessName}
          </h3>
          <p className="mt-2 inline-flex flex-wrap items-center gap-2 text-sm text-[#493B38]/75">
            <User className="size-4 shrink-0 text-[#A65D6A]" strokeWidth={1.8} aria-hidden="true" />
            <span>
              Managed by{' '}
              <strong className="font-semibold text-[#854653]">{business.managerName}</strong>
            </span>
          </p>
        </div>

        <dl className="grid gap-4 border-t border-[#E8D8C6]/80 pt-5 sm:grid-cols-2">
          {CONTACT_ROWS.map(({ key, icon: Icon, label }) => (
            <div key={key} className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#854653]">
                <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs font-medium uppercase tracking-wide text-[#493B38]/55">
                  {label}
                </dt>
                <dd className="mt-0.5 break-words text-sm font-medium text-[#493B38]">
                  {contactValues[key]}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </motion.article>
  );
}
