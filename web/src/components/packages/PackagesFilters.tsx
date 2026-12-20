'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check, RotateCcw, SlidersHorizontal, Sparkles, Users, X } from 'lucide-react';
import { useEffect } from 'react';

import type { PublicCategory } from '@/types/domain';

export interface PackageFilterValues {
  category: string;
  minPrice: string;
  maxPrice: string;
  guestCount: string;
  featured: boolean;
}

interface PackagesFiltersProps {
  values: PackageFilterValues;
  categories: PublicCategory[];
  categoriesLoading: boolean;
  categoriesError: string | null;
  priceRangeError: string | null;
  activeFilterCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onChange: <K extends keyof PackageFilterValues>(key: K, value: PackageFilterValues[K]) => void;
  onClearAll: () => void;
  totalResults?: number;
}

function FilterContent({
  values,
  categories,
  categoriesLoading,
  categoriesError,
  priceRangeError,
  activeFilterCount,
  onChange,
  onClearAll,
}: Omit<PackagesFiltersProps, 'mobileOpen' | 'onCloseMobile' | 'totalResults'>) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 border-b border-[#E8D8C6] pb-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-[#854653]" strokeWidth={1.8} aria-hidden="true" />
          <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#493B38]">
            Filters
          </h2>
          {activeFilterCount > 0 ? (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#854653] px-1.5 text-[11px] font-semibold text-[#FFFFFF]">
              {activeFilterCount}
            </span>
          ) : null}
        </div>

        {activeFilterCount > 0 ? (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[#854653] transition-colors hover:bg-[#F3E9DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0]"
          >
            <RotateCcw className="size-3" strokeWidth={2} aria-hidden="true" />
            Clear all
          </button>
        ) : null}
      </div>

      {/* Category Filter */}
      <fieldset className="space-y-2.5">
        <legend className="text-xs font-semibold uppercase tracking-[0.14em] text-[#493B38]/80">
          Category
        </legend>

        {categoriesLoading ? (
          <div className="space-y-2 pt-1" aria-label="Loading categories">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="h-9 w-full animate-pulse rounded-xl bg-[#F3E9DC]" />
            ))}
          </div>
        ) : (
          <div className="space-y-1.5 pt-1">
            <button
              type="button"
              onClick={() => onChange('category', '')}
              aria-pressed={!values.category}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] ${
                !values.category
                  ? 'bg-[#854653] text-[#FFFFFF] shadow-sm'
                  : 'text-[#493B38] hover:bg-[#F3E9DC] hover:text-[#854653]'
              }`}
            >
              <span>All Categories</span>
              {!values.category ? <Check className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" /> : null}
            </button>

            {categories.map((category) => {
              const selected =
                values.category.toLowerCase() === category.slug.toLowerCase() ||
                values.category === category.id;

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => onChange('category', selected ? '' : category.slug)}
                  aria-pressed={selected}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] ${
                    selected
                      ? 'bg-[#854653] text-[#FFFFFF] shadow-sm'
                      : 'text-[#493B38] hover:bg-[#F3E9DC] hover:text-[#854653]'
                  }`}
                >
                  <span className="truncate">{category.name}</span>
                  {selected ? <Check className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" /> : null}
                </button>
              );
            })}

            {categoriesError ? (
              <p className="pt-1 text-xs leading-5 text-[#854653]/90">{categoriesError}</p>
            ) : categories.length === 0 ? (
              <p className="pt-1 text-xs leading-5 text-[#493B38]/65">
                Categories will appear here once published.
              </p>
            ) : null}
          </div>
        )}
      </fieldset>

      <div className="h-px bg-[#E8D8C6]" />

      {/* Price Filter */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold uppercase tracking-[0.14em] text-[#493B38]/80">
          Price per person
        </legend>

        <div className="grid grid-cols-2 gap-3">
          <div className="min-w-0">
            <label htmlFor="filter-min-price" className="mb-1 block text-xs font-medium text-[#493B38]/75">
              Min
            </label>
            <input
              id="filter-min-price"
              type="number"
              inputMode="numeric"
              min={0}
              step="any"
              placeholder="0"
              value={values.minPrice}
              onChange={(event) => onChange('minPrice', event.target.value)}
              className="h-10 w-full rounded-xl border border-[#E8D8C6] bg-[#FFFFFF] px-3 text-sm text-[#493B38] placeholder:text-[#493B38]/40 focus:border-[#A65D6A] focus:outline-none focus:ring-2 focus:ring-[#D9B9B0]/60"
            />
          </div>

          <div className="min-w-0">
            <label htmlFor="filter-max-price" className="mb-1 block text-xs font-medium text-[#493B38]/75">
              Max
            </label>
            <input
              id="filter-max-price"
              type="number"
              inputMode="numeric"
              min={0}
              step="any"
              placeholder="Any"
              value={values.maxPrice}
              onChange={(event) => onChange('maxPrice', event.target.value)}
              className="h-10 w-full rounded-xl border border-[#E8D8C6] bg-[#FFFFFF] px-3 text-sm text-[#493B38] placeholder:text-[#493B38]/40 focus:border-[#A65D6A] focus:outline-none focus:ring-2 focus:ring-[#D9B9B0]/60"
            />
          </div>
        </div>

        {priceRangeError ? (
          <p role="alert" className="text-xs font-medium text-[#854653]">
            {priceRangeError}
          </p>
        ) : null}
      </fieldset>

      <div className="h-px bg-[#E8D8C6]" />

      {/* Guest Count Filter */}
      <div className="space-y-2.5">
        <label
          htmlFor="filter-guest-count"
          className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#493B38]/80"
        >
          <Users className="size-3.5 text-[#A65D6A]" strokeWidth={1.8} aria-hidden="true" />
          Guest Count
        </label>
        <input
          id="filter-guest-count"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          placeholder="Expected guests (e.g. 120)"
          value={values.guestCount}
          onChange={(event) => onChange('guestCount', event.target.value)}
          className="h-10 w-full rounded-xl border border-[#E8D8C6] bg-[#FFFFFF] px-3 text-sm text-[#493B38] placeholder:text-[#493B38]/40 focus:border-[#A65D6A] focus:outline-none focus:ring-2 focus:ring-[#D9B9B0]/60"
        />
        <p className="text-xs leading-5 text-[#493B38]/65">
          Shows packages that accommodate your expected guest count.
        </p>
      </div>

      <div className="h-px bg-[#E8D8C6]" />

      {/* Additional Filters */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold uppercase tracking-[0.14em] text-[#493B38]/80">
          Additional Filters
        </legend>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E8D8C6] bg-[#F3E9DC]/45 p-3 transition-colors hover:border-[#D9B9B0] hover:bg-[#F3E9DC]">
          <input
            type="checkbox"
            checked={values.featured}
            onChange={(event) => onChange('featured', event.target.checked)}
            className="mt-0.5 size-4 shrink-0 rounded border-[#D9B9B0] accent-[#854653] focus:ring-[#D9B9B0]"
          />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-sm font-medium text-[#493B38]">
              <Sparkles className="size-3.5 text-[#A65D6A]" strokeWidth={1.8} aria-hidden="true" />
              Featured packages
            </span>
            <span className="mt-0.5 block text-xs leading-5 text-[#493B38]/65">
              Highlight curated Feastify selections.
            </span>
          </span>
        </label>

        <div className="flex items-start gap-3 rounded-xl border border-[#E8D8C6] bg-[#FFFFFF] p-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded bg-[#854653] text-[#FFFFFF]"
          >
            <Check className="size-3" strokeWidth={2.5} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#493B38]">Available &amp; approved only</p>
            <p className="mt-0.5 text-xs leading-5 text-[#493B38]/65">
              Pending, rejected, or inactive packages are automatically hidden.
            </p>
          </div>
        </div>
      </fieldset>
    </div>
  );
}

export function PackagesFilters(props: PackagesFiltersProps) {
  const { mobileOpen, onCloseMobile, totalResults } = props;

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onCloseMobile();
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        aria-label="Filter catering packages"
        className="hidden lg:block lg:w-[270px] lg:shrink-0"
      >
        <div className="sticky top-24 rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-5 shadow-sm">
          <FilterContent
            values={props.values}
            categories={props.categories}
            categoriesLoading={props.categoriesLoading}
            categoriesError={props.categoriesError}
            priceRangeError={props.priceRangeError}
            activeFilterCount={props.activeFilterCount}
            onChange={props.onChange}
            onClearAll={props.onClearAll}
          />
        </div>
      </aside>

      {/* Mobile & Tablet Filter Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter catering packages"
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <motion.button
              type="button"
              aria-label="Close filters"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-[#493B38]/40 backdrop-blur-[2px]"
            />

            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 flex h-full w-full max-w-xs flex-col bg-[#FFFFFF] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#E8D8C6] px-5 py-4">
                <span className="text-base font-semibold text-[#493B38]">Refine Packages</span>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close filter drawer"
                  className="inline-flex size-9 items-center justify-center rounded-full border border-[#E8D8C6] text-[#493B38] transition-colors hover:bg-[#F3E9DC] hover:text-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0]"
                >
                  <X className="size-4" strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5">
                <FilterContent
                  values={props.values}
                  categories={props.categories}
                  categoriesLoading={props.categoriesLoading}
                  categoriesError={props.categoriesError}
                  priceRangeError={props.priceRangeError}
                  activeFilterCount={props.activeFilterCount}
                  onChange={props.onChange}
                  onClearAll={props.onClearAll}
                />
              </div>

              <div className="border-t border-[#E8D8C6] bg-[#F3E9DC]/40 p-4">
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[#A65D6A] px-5 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0]"
                >
                  {totalResults !== undefined ? `View ${totalResults} Packages` : 'Apply Filters'}
                </button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
