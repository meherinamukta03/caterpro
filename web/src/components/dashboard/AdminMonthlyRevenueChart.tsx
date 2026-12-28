'use client';

import { formatCurrencyMinor } from '@/utils/format';

export interface MonthlyRevenuePoint {
  year: number;
  month: number;
  label: string;
  revenueMinor: number;
  transactions: number;
}

export function AdminMonthlyRevenueChart({
  points,
  currency,
  title = 'Monthly verified revenue',
}: {
  points: MonthlyRevenuePoint[];
  currency: string;
  title?: string;
}) {
  const max = Math.max(0, ...points.map((point) => point.revenueMinor));
  const total = points.reduce((sum, point) => sum + point.revenueMinor, 0);

  return (
    <article className="rounded-2xl border border-[#E8D8C6] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-[#493B38]">{title}</h2>
          <p className="mt-1 text-xs text-[#766762]">
            {points.length ? `Last ${points.length} months · total ${formatCurrencyMinor(total, currency)}` : 'No verified payments yet'}
          </p>
        </div>
        <span className="rounded-full bg-[#FAF7F3] px-2.5 py-1 text-xs font-medium text-[#854653]">Stripe verified</span>
      </div>

      {total === 0 ? (
        <p className="mt-8 rounded-xl bg-[#FAF7F3] p-6 text-center text-sm text-[#766762]">
          No verified Stripe revenue in this period yet. Paid bookings appear here automatically.
        </p>
      ) : (
        <div className="mt-6">
          <div className="flex h-44 items-end gap-2 sm:gap-3">
            {points.map((point) => {
              const height = max > 0 ? (point.revenueMinor / max) * 100 : 0;
              return (
                <div key={`${point.year}-${point.month}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" title={`${point.label} ${point.year}: ${formatCurrencyMinor(point.revenueMinor, currency)} (${point.transactions} transactions)`}>
                  <span className="text-[10px] font-medium text-[#854653]">
                    {point.revenueMinor > 0 ? `${Math.round(point.revenueMinor / 100).toLocaleString()}` : ''}
                  </span>
                  <div
                    className={`w-full max-w-12 rounded-t transition-all ${point.revenueMinor > 0 ? 'bg-[#A65D6A]' : 'bg-[#F3E9DC]'}`}
                    style={{ height: `${point.revenueMinor > 0 ? Math.max(4, height) : 2}%` }}
                    role="img"
                    aria-label={`${point.label} ${point.year}: ${formatCurrencyMinor(point.revenueMinor, currency)}`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-2 border-t border-[#F0E8E0] pt-2 sm:gap-3">
            {points.map((point) => (
              <span key={`${point.year}-${point.month}`} className="flex-1 text-center text-xs text-[#766762]">
                {point.label} {String(point.year).slice(-2)}
              </span>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
