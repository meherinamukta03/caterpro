'use client';

import { Download, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import AdminAnalyticsDetails from '@/components/dashboard/AdminAnalyticsDetails';
import { AdminMonthlyRevenueChart } from '@/components/dashboard/AdminMonthlyRevenueChart';
import { getAdminAnalytics, type AdminAnalytics } from '@/services/admin.service';
import { formatCurrencyMinor } from '@/utils/format';

export default function AdminAnalyticsPage() {
  const [months, setMonths] = useState(6);
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getAdminAnalytics(months));
    } catch {
      setError('Analytics data is unavailable. Please try again.');
      toast.error('Could not load analytics.');
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    void load();
  }, [load]);

  function exportCsv() {
    if (!data) return;
    const escape = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const rows: Array<Array<string | number>> = [
      ['Monthly verified revenue'],
      ['Year', 'Month', 'Revenue (BDT)', 'Transactions'],
      ...data.monthlyRevenue.map((m) => [m.year, m.month, (m.revenueMinor / 100).toFixed(2), m.transactions]),
      [],
      ['Popular catering packages'],
      ['Rank', 'Package', 'Category', 'Bookings', 'Price per person (BDT)'],
      ...data.popularPackages.map((p, index) => [
        index + 1,
        p.packageName,
        p.categoryName,
        p.bookingCount,
        (p.pricePerPersonMinor / 100).toFixed(2),
      ]),
      [],
      ['Booking status distribution'],
      ['Status', 'Count'],
      ...data.bookingStatuses.map((s) => [s.status, s.count]),
    ];
    const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `feastify-admin-analytics-${months}m.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (error) {
    return (
      <section className="space-y-5">
        <h1 className="text-2xl font-semibold text-[#493B38]">Analytics & Reports</h1>
        <div role="alert" className="rounded-2xl border border-[#E8D8C6] bg-white p-6 text-sm text-[#854653]">
          <p>{error}</p>
          <button type="button" onClick={() => void load()} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#854653] px-4 py-2 text-xs font-semibold text-white">
            <RefreshCw className="size-3.5" /> Retry
          </button>
        </div>
      </section>
    );
  }

  if (loading || !data) {
    return (
      <div className="space-y-5">
        <div className="h-12 animate-pulse rounded-2xl bg-white" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />)}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  const currency = data.stats.currency;
  const totalBookings = Math.max(1, data.stats.totalBookings);
  const kpis = [
    { label: 'Verified revenue received', value: formatCurrencyMinor(data.stats.revenueMinor, currency), hint: `${data.stats.successfulPayments} successful Stripe payments` },
    { label: 'Total bookings', value: data.stats.totalBookings, hint: `${data.stats.completedEvents} completed events` },
    { label: 'Completed awaiting payment', value: data.stats.completedAwaitingPayment, hint: 'Completed events without verified payment' },
    { label: 'Average booking value', value: formatCurrencyMinor(Math.round(data.stats.revenueMinor / totalBookings), currency), hint: 'Verified revenue / total bookings' },
  ];
  const maxStatus = Math.max(1, ...data.bookingStatuses.map((s) => s.count));

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E8D8C6] bg-white p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#A65D6A]">Platform reports</p>
          <h1 className="mt-2 text-2xl font-semibold text-[#493B38]">Analytics & Reports</h1>
          <p className="mt-1 text-sm text-[#766762]">Revenue, booking trends, and package performance from live platform data.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-medium text-[#766762]">
            Period
            <select
              aria-label="Analytics period"
              value={months}
              onChange={(event) => setMonths(Number(event.target.value))}
              className="ml-2 rounded-xl border border-[#E8D8C6] bg-white px-3 py-2 text-sm text-[#493B38] outline-none focus:border-[#A65D6A]"
            >
              <option value={6}>Last 6 months</option>
              <option value={12}>Last 12 months</option>
            </select>
          </label>
          <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8D8C6] px-3 py-2 text-sm font-semibold text-[#854653]">
            <Download className="size-4" /> Export CSV
          </button>
          <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-1.5 rounded-xl bg-[#854653] px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">
            <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <article key={kpi.label} className="rounded-2xl border border-[#E8D8C6] bg-white p-5">
            <p className="text-sm text-[#766762]">{kpi.label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#854653]">{kpi.value}</p>
            <p className="mt-1 text-xs text-[#766762]">{kpi.hint}</p>
          </article>
        ))}
      </div>

      <section className="grid gap-5 xl:grid-cols-2">
        <AdminMonthlyRevenueChart points={data.monthlyRevenue} currency={currency} title={`Verified revenue · last ${data.rangeMonths} months`} />
        <article className="rounded-2xl border border-[#E8D8C6] bg-white p-5">
          <h2 className="font-semibold text-[#493B38]">Booking status distribution</h2>
          <p className="mt-1 text-xs text-[#766762]">{data.stats.totalBookings} total bookings</p>
          {data.bookingStatuses.length ? (
            <div className="mt-5 space-y-3">
              {data.bookingStatuses.map((item) => (
                <div key={item.status} className="grid grid-cols-[minmax(5.5rem,auto)_1fr_2.5rem] items-center gap-2 text-sm sm:gap-3">
                  <span>{item.status.replaceAll('_', ' ')}</span>
                  <div className="h-2.5 rounded bg-[#F3E9DC]">
                    <div className="h-2.5 rounded bg-[#A65D6A]" style={{ width: `${(item.count / maxStatus) * 100}%` }} />
                  </div>
                  <b className="text-right">{item.count}</b>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-8 rounded-xl bg-[#FAF7F3] p-6 text-center text-sm text-[#766762]">No booking activity yet.</p>
          )}
        </article>
      </section>

      <AdminAnalyticsDetails
        packages={data.popularPackages}
        awaiting={data.awaitingPayments}
        paymentStatuses={data.paymentStatusDistribution}
        currency={currency}
      />
    </section>
  );
}
