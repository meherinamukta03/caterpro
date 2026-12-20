'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

import type { PaginationMeta } from '@/types/domain';

interface PackagesPaginationProps {
  meta: PaginationMeta;
  disabled?: boolean;
  onPageChange: (page: number) => void;
}

type PageToken = number | 'ellipsis-start' | 'ellipsis-end';

function buildPageTokens(current: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const tokens: PageToken[] = [1];
  const windowStart = Math.max(2, current - 1);
  const windowEnd = Math.min(totalPages - 1, current + 1);

  if (windowStart > 2) {
    tokens.push('ellipsis-start');
  }

  for (let page = windowStart; page <= windowEnd; page += 1) {
    tokens.push(page);
  }

  if (windowEnd < totalPages - 1) {
    tokens.push('ellipsis-end');
  }

  tokens.push(totalPages);
  return tokens;
}

export function PackagesPagination({
  meta,
  disabled = false,
  onPageChange,
}: PackagesPaginationProps) {
  const { page, totalPages, hasPrev, hasNext } = meta;

  if (totalPages <= 1) return null;

  const tokens = buildPageTokens(page, totalPages);
  const prevDisabled = disabled || !hasPrev || page <= 1;
  const nextDisabled = disabled || !hasNext || page >= totalPages;

  return (
    <nav
      aria-label="Pagination"
      className="mt-10 flex flex-wrap items-center justify-center gap-2 border-t border-[#E8D8C6] pt-8"
    >
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={prevDisabled}
        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#D9B9B0] bg-[#FFFFFF] px-4 text-sm font-medium text-[#493B38] transition-colors hover:bg-[#F3E9DC] hover:text-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] disabled:cursor-not-allowed disabled:border-[#E8D8C6] disabled:bg-[#F3E9DC]/50 disabled:text-[#493B38]/40"
      >
        <ChevronLeft className="size-4" strokeWidth={1.8} aria-hidden="true" />
        <span className="hidden sm:inline">Previous</span>
      </button>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {tokens.map((token) => {
          if (typeof token !== 'number') {
            return (
              <span
                key={token}
                aria-hidden="true"
                className="inline-flex h-10 min-w-8 items-center justify-center text-sm text-[#493B38]/50"
              >
                &hellip;
              </span>
            );
          }

          const isCurrent = token === page;

          return (
            <button
              key={token}
              type="button"
              onClick={() => onPageChange(token)}
              disabled={disabled || isCurrent}
              aria-current={isCurrent ? 'page' : undefined}
              aria-label={`Page ${token}`}
              className={`inline-flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] ${
                isCurrent
                  ? 'bg-[#854653] text-[#FFFFFF] shadow-sm'
                  : 'border border-[#E8D8C6] bg-[#FFFFFF] text-[#493B38] hover:border-[#D9B9B0] hover:bg-[#F3E9DC] hover:text-[#854653] disabled:cursor-not-allowed disabled:opacity-60'
              }`}
            >
              {token}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={nextDisabled}
        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-[#D9B9B0] bg-[#FFFFFF] px-4 text-sm font-medium text-[#493B38] transition-colors hover:bg-[#F3E9DC] hover:text-[#854653] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B9B0] disabled:cursor-not-allowed disabled:border-[#E8D8C6] disabled:bg-[#F3E9DC]/50 disabled:text-[#493B38]/40"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
      </button>
    </nav>
  );
}
