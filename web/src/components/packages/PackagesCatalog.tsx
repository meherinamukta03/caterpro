'use client';

import { motion } from 'framer-motion';
import {
  ChevronRight,
  Home,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { PUBLIC_ROUTES } from '@/constants/routes';
import { useDebounce } from '@/hooks/useDebounce';
import {
  getPackageApiErrorMessage,
  getPackages,
  getPublicCategories,
} from '@/services/package.service';
import type { PackageSort, PackageSummary, PaginationMeta, PublicCategory } from '@/types/domain';

import { PackageCard, PackageCardSkeleton } from './PackageCard';
import { PackagesFilters, type PackageFilterValues } from './PackagesFilters';
import { PackagesPagination } from './PackagesPagination';

const DEFAULT_LIMIT = 9;
const SORT_OPTIONS: ReadonlyArray<{ value: PackageSort; label: string }> = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc', label: 'Name: A to Z' },
];

const INITIAL_META: PaginationMeta = {
  page: 1,
  limit: DEFAULT_LIMIT,
  total: 0,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
};

type LoadState = 'loading' | 'ready' | 'error';

function parseSort(value: string | null): PackageSort {
  if (value === 'price_asc' || value === 'price_desc' || value === 'name_asc') {
    return value;
  }
  return 'newest';
}

function parsePage(value: string | null): number {
  if (!value) return 1;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function parseNonNegativeNumber(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

function parsePositiveInteger(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || parsed <= 0 || String(parsed) !== trimmed) return undefined;
  return parsed;
}

function sanitizeNumericQuery(value: string | null, positiveIntOnly = false): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  const parsed = positiveIntOnly ? parsePositiveInteger(trimmed) : parseNonNegativeNumber(trimmed);
  return parsed === undefined ? '' : String(parsed);
}

function buildSearchParamsString(state: {
  search: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  guestCount: string;
  featured: boolean;
  sort: PackageSort;
  page: number;
}): string {
  const params = new URLSearchParams();

  if (state.search.trim()) params.set('search', state.search.trim());
  if (state.category.trim()) params.set('category', state.category.trim());
  if (state.minPrice.trim()) params.set('minPrice', state.minPrice.trim());
  if (state.maxPrice.trim()) params.set('maxPrice', state.maxPrice.trim());
  if (state.guestCount.trim()) params.set('guestCount', state.guestCount.trim());
  if (state.featured) params.set('featured', 'true');
  if (state.sort !== 'newest') params.set('sort', state.sort);
  if (state.page > 1) params.set('page', String(state.page));

  return params.toString();
}

export function PackagesCatalog() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const resultsTopRef = useRef<HTMLDivElement | null>(null);
  const lastWrittenQueryRef = useRef<string | null>(null);

  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') ?? '');
  const [filters, setFilters] = useState<PackageFilterValues>(() => ({
    category: searchParams.get('category') ?? '',
    minPrice: sanitizeNumericQuery(searchParams.get('minPrice')),
    maxPrice: sanitizeNumericQuery(searchParams.get('maxPrice')),
    guestCount: sanitizeNumericQuery(searchParams.get('guestCount'), true),
    featured: searchParams.get('featured') === 'true',
  }));
  const [sort, setSort] = useState<PackageSort>(() => parseSort(searchParams.get('sort')));
  const [page, setPage] = useState<number>(() => parsePage(searchParams.get('page')));

  const debouncedSearch = useDebounce(searchInput, 400);
  const debouncedMinPrice = useDebounce(filters.minPrice, 400);
  const debouncedMaxPrice = useDebounce(filters.maxPrice, 400);
  const debouncedGuestCount = useDebounce(filters.guestCount, 400);

  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const [packages, setPackages] = useState<PackageSummary[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(INITIAL_META);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync external URL changes (e.g., browser back/forward) back into local state.
  const currentSearchParamsString = searchParams.toString();
  useEffect(() => {
    if (lastWrittenQueryRef.current === currentSearchParamsString) {
      return;
    }

    lastWrittenQueryRef.current = currentSearchParamsString;
    setSearchInput(searchParams.get('search') ?? '');
    setFilters({
      category: searchParams.get('category') ?? '',
      minPrice: sanitizeNumericQuery(searchParams.get('minPrice')),
      maxPrice: sanitizeNumericQuery(searchParams.get('maxPrice')),
      guestCount: sanitizeNumericQuery(searchParams.get('guestCount'), true),
      featured: searchParams.get('featured') === 'true',
    });
    setSort(parseSort(searchParams.get('sort')));
    setPage(parsePage(searchParams.get('page')));
  }, [currentSearchParamsString, searchParams]);

  const parsedMinPrice = parseNonNegativeNumber(debouncedMinPrice);
  const parsedMaxPrice = parseNonNegativeNumber(debouncedMaxPrice);
  const parsedGuestCount = parsePositiveInteger(debouncedGuestCount);

  const liveMinPrice = parseNonNegativeNumber(filters.minPrice);
  const liveMaxPrice = parseNonNegativeNumber(filters.maxPrice);

  const priceRangeError = useMemo(() => {
    if (filters.minPrice.trim() && liveMinPrice === undefined) {
      return 'Minimum price must be a non-negative number.';
    }
    if (filters.maxPrice.trim() && liveMaxPrice === undefined) {
      return 'Maximum price must be a non-negative number.';
    }
    if (liveMinPrice !== undefined && liveMaxPrice !== undefined && liveMinPrice > liveMaxPrice) {
      return 'Minimum price cannot be greater than maximum price.';
    }
    return null;
  }, [filters.minPrice, filters.maxPrice, liveMinPrice, liveMaxPrice]);

  const hasInvalidDebouncedPrice =
    parsedMinPrice !== undefined &&
    parsedMaxPrice !== undefined &&
    parsedMinPrice > parsedMaxPrice;

  const normalizedQueryState = useMemo(
    () => ({
      search: debouncedSearch.trim(),
      category: filters.category.trim(),
      minPrice: parsedMinPrice !== undefined ? String(parsedMinPrice) : '',
      maxPrice: parsedMaxPrice !== undefined ? String(parsedMaxPrice) : '',
      guestCount: parsedGuestCount !== undefined ? String(parsedGuestCount) : '',
      featured: filters.featured,
      sort,
      page,
    }),
    [
      debouncedSearch,
      filters.category,
      parsedMinPrice,
      parsedMaxPrice,
      parsedGuestCount,
      filters.featured,
      sort,
      page,
    ],
  );

  // Sync active filters, search, sort, and page to the URL without a full-page reload.
  useEffect(() => {
    const nextQuery = buildSearchParamsString(normalizedQueryState);
    if (nextQuery === currentSearchParamsString) {
      return;
    }

    lastWrittenQueryRef.current = nextQuery;
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
  }, [normalizedQueryState, currentSearchParamsString, pathname, router]);

  // Fetch public categories from backend once on mount.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadCategories() {
      setCategoriesLoading(true);
      setCategoriesError(null);

      try {
        const list = await getPublicCategories(controller.signal);
        if (!active) return;
        setCategories(list);
      } catch {
        if (!active || controller.signal.aborted) return;
        setCategories([]);
        setCategoriesError('Categories are temporarily unavailable.');
      } finally {
        if (active) setCategoriesLoading(false);
      }
    }

    void loadCategories();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  // Fetch filtered, sorted, paginated packages from backend.
  useEffect(() => {
    if (hasInvalidDebouncedPrice) return;

    const controller = new AbortController();
    let active = true;

    async function loadPackages() {
      setLoadState('loading');
      setErrorMessage(null);

      try {
        const result = await getPackages(
          {
            search: normalizedQueryState.search || undefined,
            category: normalizedQueryState.category || undefined,
            minPrice: parsedMinPrice,
            maxPrice: parsedMaxPrice,
            guestCount: parsedGuestCount,
            featured: normalizedQueryState.featured || undefined,
            sort: normalizedQueryState.sort,
            page: normalizedQueryState.page,
            limit: DEFAULT_LIMIT,
          },
          controller.signal,
        );

        if (!active) return;

        setPackages(result.items);
        setMeta(result.meta);
        setLoadState('ready');
      } catch (caught) {
        if (!active || controller.signal.aborted) return;

        setPackages([]);
        setErrorMessage(getPackageApiErrorMessage(caught, 'catering packages'));
        setLoadState('error');
      }
    }

    void loadPackages();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    hasInvalidDebouncedPrice,
    normalizedQueryState.search,
    normalizedQueryState.category,
    normalizedQueryState.featured,
    normalizedQueryState.sort,
    normalizedQueryState.page,
    parsedMinPrice,
    parsedMaxPrice,
    parsedGuestCount,
    retryToken,
  ]);

  const handleFilterChange = useCallback(
    <K extends keyof PackageFilterValues>(key: K, value: PackageFilterValues[K]) => {
      setFilters((previous) => ({ ...previous, [key]: value }));
      setPage(1);
    },
    [],
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearchInput(value);
    setPage(1);
  }, []);

  const handleSortChange = useCallback((value: PackageSort) => {
    setSort(value);
    setPage(1);
  }, []);

  const handleClearFilters = useCallback(() => {
    setSearchInput('');
    setFilters({
      category: '',
      minPrice: '',
      maxPrice: '',
      guestCount: '',
      featured: false,
    });
    setSort('newest');
    setPage(1);
  }, []);

  const handlePageChange = useCallback((nextPage: number) => {
    setPage(nextPage);
    if (resultsTopRef.current) {
      resultsTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const activeCategoryLabel = useMemo(() => {
    if (!filters.category) return '';
    const match = categories.find(
      (item) =>
        item.slug.toLowerCase() === filters.category.toLowerCase() || item.id === filters.category,
    );
    return match?.name ?? filters.category;
  }, [categories, filters.category]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.category) count += 1;
    if (filters.minPrice.trim()) count += 1;
    if (filters.maxPrice.trim()) count += 1;
    if (filters.guestCount.trim()) count += 1;
    if (filters.featured) count += 1;
    return count;
  }, [filters]);

  const hasAnyActiveCriteria = activeFilterCount > 0 || Boolean(searchInput.trim());

  const rangeStart = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const rangeEnd = Math.min(meta.page * meta.limit, meta.total);

  return (
    <main className="mx-auto w-full max-w-7xl overflow-x-clip px-4 pb-16 pt-8 sm:px-6 sm:pt-10 lg:px-8 lg:pb-20">
      {/* Page Header */}
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="rounded-3xl border border-[#E8D8C6] bg-gradient-to-br from-[#FFFFFF] via-[#FFFFFF] to-[#F3E9DC] px-6 py-8 shadow-sm sm:px-10 sm:py-10"
      >
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm">
          <Link
            href={PUBLIC_ROUTES.HOME}
            className="inline-flex items-center gap-1 font-medium text-[#854653] transition-colors hover:text-[#A65D6A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] rounded"
          >
            <Home className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
            Home
          </Link>
          <ChevronRight className="size-3.5 text-[#493B38]/40" aria-hidden="true" />
          <span aria-current="page" className="font-medium text-[#493B38]/75">
            Catering Packages
          </span>
        </nav>

        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.22em] text-[#A65D6A]">
          EXPLORE OUR COLLECTION
        </p>
        <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-[#493B38] sm:text-4xl lg:text-5xl">
          Explore Our Catering Packages
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-[#493B38]/80 sm:text-base">
          Discover delicious catering packages crafted for weddings, corporate events, birthdays,
          family gatherings, and every special occasion.
        </p>
      </motion.header>

      {/* Catalog Layout */}
      <div ref={resultsTopRef} className="mt-8 scroll-mt-24 flex flex-col gap-8 lg:flex-row lg:items-start">
        <PackagesFilters
          values={filters}
          categories={categories}
          categoriesLoading={categoriesLoading}
          categoriesError={categoriesError}
          priceRangeError={priceRangeError}
          activeFilterCount={activeFilterCount}
          mobileOpen={mobileFiltersOpen}
          onCloseMobile={() => setMobileFiltersOpen(false)}
          onChange={handleFilterChange}
          onClearAll={handleClearFilters}
          totalResults={loadState === 'ready' ? meta.total : undefined}
        />

        <div className="min-w-0 flex-1">
          {/* Search, Filter Toggle & Sort Toolbar */}
          <div className="rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              {/* Search Input */}
              <div className="relative min-w-0 flex-1">
                <label htmlFor="package-search" className="sr-only">
                  Search catering packages
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#A65D6A]"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <input
                  id="package-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => handleSearchChange(event.target.value)}
                  placeholder="Search by package name, description, category, or menu item..."
                  className="h-11 w-full rounded-full border border-[#E8D8C6] bg-[#F3E9DC]/35 pl-10 pr-10 text-sm text-[#493B38] placeholder:text-[#493B38]/45 transition-colors focus:border-[#A65D6A] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#D9B9B0]/60 [&::-webkit-search-cancel-button]:hidden"
                />
                {searchInput ? (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-[#493B38]/60 transition-colors hover:bg-[#E8D8C6]/70 hover:text-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0]"
                  >
                    <X className="size-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div className="flex items-center gap-2.5">
                {/* Mobile / Tablet Filter Trigger */}
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-[#D9B9B0] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#854653] transition-colors hover:bg-[#F3E9DC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] lg:hidden"
                >
                  <SlidersHorizontal className="size-4" strokeWidth={1.8} aria-hidden="true" />
                  <span>Filters</span>
                  {activeFilterCount > 0 ? (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#854653] px-1.5 text-[11px] font-semibold text-[#FFFFFF]">
                      {activeFilterCount}
                    </span>
                  ) : null}
                </button>

                {/* Sort Select */}
                <div className="relative min-w-0 flex-1 md:w-52 md:flex-none">
                  <label htmlFor="package-sort" className="sr-only">
                    Sort catering packages
                  </label>
                  <select
                    id="package-sort"
                    value={sort}
                    onChange={(event) => handleSortChange(parseSort(event.target.value))}
                    className="h-11 w-full cursor-pointer appearance-none rounded-full border border-[#E8D8C6] bg-[#FFFFFF] pl-4 pr-9 text-sm font-medium text-[#493B38] transition-colors hover:border-[#D9B9B0] focus:border-[#A65D6A] focus:outline-none focus:ring-2 focus:ring-[#D9B9B0]/60"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronRight
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 rotate-90 text-[#854653]"
                    strokeWidth={1.8}
                  />
                </div>
              </div>
            </div>

            {/* Active Filter Summary & Chips */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8D8C6]/70 pt-3.5 text-xs sm:text-sm">
              <p className="text-[#493B38]/75">
                {loadState === 'loading' ? (
                  'Updating packages...'
                ) : loadState === 'error' ? (
                  'Packages could not be loaded'
                ) : meta.total === 0 ? (
                  '0 packages matched your criteria'
                ) : (
                  <>
                    Showing <strong className="font-semibold text-[#493B38]">{rangeStart}&ndash;{rangeEnd}</strong> of{' '}
                    <strong className="font-semibold text-[#493B38]">{meta.total}</strong>{' '}
                    {meta.total === 1 ? 'package' : 'packages'}
                  </>
                )}
              </p>

              {hasAnyActiveCriteria ? (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="text-xs font-semibold text-[#854653] underline-offset-4 transition-colors hover:text-[#A65D6A] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] rounded"
                >
                  Clear all filters
                </button>
              ) : null}
            </div>

            {hasAnyActiveCriteria ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {searchInput.trim() ? (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B9B0] bg-[#F3E9DC] px-3 py-1 text-xs font-medium text-[#493B38] transition-colors hover:bg-[#E8D8C6]"
                  >
                    <span>Search: &ldquo;{searchInput.trim()}&rdquo;</span>
                    <X className="size-3.5 text-[#854653]" aria-hidden="true" />
                  </button>
                ) : null}

                {filters.category ? (
                  <button
                    type="button"
                    onClick={() => handleFilterChange('category', '')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B9B0] bg-[#F3E9DC] px-3 py-1 text-xs font-medium text-[#493B38] transition-colors hover:bg-[#E8D8C6]"
                  >
                    <span>Category: {activeCategoryLabel}</span>
                    <X className="size-3.5 text-[#854653]" aria-hidden="true" />
                  </button>
                ) : null}

                {filters.minPrice.trim() ? (
                  <button
                    type="button"
                    onClick={() => handleFilterChange('minPrice', '')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B9B0] bg-[#F3E9DC] px-3 py-1 text-xs font-medium text-[#493B38] transition-colors hover:bg-[#E8D8C6]"
                  >
                    <span>Min price: {filters.minPrice.trim()}</span>
                    <X className="size-3.5 text-[#854653]" aria-hidden="true" />
                  </button>
                ) : null}

                {filters.maxPrice.trim() ? (
                  <button
                    type="button"
                    onClick={() => handleFilterChange('maxPrice', '')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B9B0] bg-[#F3E9DC] px-3 py-1 text-xs font-medium text-[#493B38] transition-colors hover:bg-[#E8D8C6]"
                  >
                    <span>Max price: {filters.maxPrice.trim()}</span>
                    <X className="size-3.5 text-[#854653]" aria-hidden="true" />
                  </button>
                ) : null}

                {filters.guestCount.trim() ? (
                  <button
                    type="button"
                    onClick={() => handleFilterChange('guestCount', '')}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B9B0] bg-[#F3E9DC] px-3 py-1 text-xs font-medium text-[#493B38] transition-colors hover:bg-[#E8D8C6]"
                  >
                    <span>Guests: {filters.guestCount.trim()}</span>
                    <X className="size-3.5 text-[#854653]" aria-hidden="true" />
                  </button>
                ) : null}

                {filters.featured ? (
                  <button
                    type="button"
                    onClick={() => handleFilterChange('featured', false)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B9B0] bg-[#F3E9DC] px-3 py-1 text-xs font-medium text-[#493B38] transition-colors hover:bg-[#E8D8C6]"
                  >
                    <span>Featured only</span>
                    <X className="size-3.5 text-[#854653]" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Results Area */}
          <div className="mt-6">
            {loadState === 'loading' ? (
              <div
                aria-busy="true"
                aria-label="Loading catering packages"
                className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                {Array.from({ length: DEFAULT_LIMIT }, (_, index) => (
                  <PackageCardSkeleton key={index} />
                ))}
              </div>
            ) : null}

            {loadState === 'error' ? (
              <div
                role="alert"
                className="rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-10 text-center shadow-sm"
              >
                <p className="text-base font-semibold text-[#854653]">
                  Unable to load catering packages
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#493B38]/75">
                  {errorMessage}
                </p>
                <button
                  type="button"
                  onClick={() => setRetryToken((value) => value + 1)}
                  className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#A65D6A] px-6 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF]"
                >
                  <RefreshCw className="size-4" strokeWidth={1.8} aria-hidden="true" />
                  Retry
                </button>
              </div>
            ) : null}

            {loadState === 'ready' && packages.length === 0 ? (
              <div className="rounded-2xl border border-[#E8D8C6] bg-[#FFFFFF] p-10 text-center shadow-sm">
                <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#F3E9DC] text-[#854653]">
                  <UtensilsCrossed className="size-7" strokeWidth={1.6} aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-lg font-semibold text-[#493B38]">
                  No catering packages found.
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#493B38]/75">
                  {hasAnyActiveCriteria
                    ? 'Try adjusting your search keywords, price range, category, or guest count to see more options.'
                    : 'Approved and active catering packages will appear here as soon as they are published.'}
                </p>
                {hasAnyActiveCriteria ? (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-[#A65D6A] px-6 text-sm font-semibold text-[#FFFFFF] transition-colors hover:bg-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF]"
                  >
                    Clear Filters
                  </button>
                ) : null}
              </div>
            ) : null}

            {loadState === 'ready' && packages.length > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {packages.map((pkg, index) => (
                    <PackageCard key={pkg.id} pkg={pkg} animateOnMount index={index} />
                  ))}
                </div>

                <PackagesPagination
                  meta={meta}
                  onPageChange={handlePageChange}
                />
              </>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}
