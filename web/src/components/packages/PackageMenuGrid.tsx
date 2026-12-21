'use client';

import { motion, type Variants } from 'framer-motion';
import Image from 'next/image';

import { isImgBBDirectImageUrl } from '@/constants/images';

import { PackageImagePlaceholder } from './PackageCard';
import type { PackageMenuItem } from './package-detail.types';

const menuContainer: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};

const menuItem: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
};

const FOOD_CATEGORY_ACCENT: Record<string, string> = {
  'Main Course': 'bg-[#854653] text-[#FFFFFF]',
  Appetizer: 'bg-[#A65D6A] text-[#FFFFFF]',
  Salad: 'bg-[#FFFFFF]/95 text-[#854653] ring-1 ring-[#D9B9B0]',
  Dessert: 'bg-[#FFFFFF]/95 text-[#854653] ring-1 ring-[#D9B9B0]',
  Beverage: 'bg-[#FFFFFF]/95 text-[#854653] ring-1 ring-[#D9B9B0]',
};

const DEFAULT_ACCENT = 'bg-[#FFFFFF]/95 text-[#854653] ring-1 ring-[#D9B9B0]';

interface PackageMenuGridProps {
  items: PackageMenuItem[];
}

export function PackageMenuGrid({ items }: PackageMenuGridProps) {
  return (
    <motion.div
      variants={menuContainer}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {items.map((item) => {
        const showImage = Boolean(item.imageUrl && isImgBBDirectImageUrl(item.imageUrl));
        const accent = FOOD_CATEGORY_ACCENT[item.foodCategory] ?? DEFAULT_ACCENT;

        return (
          <motion.article
            key={item.id}
            variants={menuItem}
            whileHover={{ y: -4 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] shadow-sm transition-shadow duration-200 hover:border-[#D9B9B0] hover:shadow-lg"
          >
            <div className="relative aspect-[4/3] w-full max-w-full overflow-hidden bg-[#F3E9DC]">
              {showImage && item.imageUrl ? (
                <Image
                  src={item.imageUrl}
                  alt={item.imageAlt || `${item.name} dish presentation`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                />
              ) : (
                <PackageImagePlaceholder label={item.name} />
              )}

              <span
                className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide shadow-sm ${accent}`}
              >
                {item.foodCategory}
              </span>
            </div>

            <div className="flex flex-1 flex-col p-5">
              <h3 className="line-clamp-1 text-base font-semibold text-[#493B38]" title={item.name}>
                {item.name}
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#493B38]/75">{item.description}</p>
            </div>
          </motion.article>
        );
      })}
    </motion.div>
  );
}
