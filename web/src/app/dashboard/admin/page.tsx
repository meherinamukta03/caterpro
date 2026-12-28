'use client';

import { RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import AdminAnalyticsDetails from '@/components/dashboard/AdminAnalyticsDetails';
import { AdminMonthlyRevenueChart } from '@/components/dashboard/AdminMonthlyRevenueChart';
import { getAdminOverview, type AdminOverview } from '@/services/admin.service';
import { getMyProfile } from '@/services/profile.service';
import { formatCurrencyMinor, formatDate } from '@/utils/format';

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [name, setName] = useState('Administrator');
  const [image, setImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const overview = await getAdminOverview();
      setData(overview);
    } catch {
      setError('Dashboard data is unavailable. Please try again.');
      toast.error('Could not load admin overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    // Profile is decorative here; a profile failure must not block the overview.
    void getMyProfile()
      .then((profile) => {
        setName(profile.name);
        setImage(profile.image);
      })
      .catch(() => undefined);
  }, [load]);

  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-[#E8D8C6] bg-white p-6 text-sm text-[#854653]">
        <p>{error}</p>
        <button type="button" onClick={() => void load()} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[#854653] px-4 py-2 text-xs font-semibold text-white">
          <RefreshCw className="size-3.5" /> Retry
        </button>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="space-y-4" aria-live="polite">
        <div className="h-24 animate-pulse rounded-2xl bg-white" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 7 }, (_, i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />)}
        </div>
      </div>
    );
  }

  const stats = [
    ['Total registered customers', data.stats.customers],
    ['Total catering managers', data.stats.managers],
    ['Total catering packages', data.stats.packages],
    ['Total bookings', data.stats.totalBookings],
    ['Total completed events', data.stats.completedEvents],
    ['Total revenue received', formatCurrencyMinor(data.stats.revenueMinor, data.stats.currency)],
    ['Completed bookings awaiting payment', data.stats.completedAwaitingPayment],
  ];
  const max = Math.max(1, ...data.bookingStatuses.map((item) => item.count));

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between rounded-3xl border border-[#E8D8C6] bg-white p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#A65D6A]">Platform administration</p>
          <h1 className="mt-2 text-2xl font-semibold text-[#493B38]">Welcome, {name}</h1>
          <p className="mt-1 text-sm text-[#766762]">Feastify platform overview · <Link href="/dashboard/admin/analytics" className="font-semibold text-[#854653] underline-offset-4 hover:underline">View full analytics</Link></p>
        </div>
        <div className="size-14 overflow-hidden rounded-full bg-[#F3E9DC]">
          {image && <img src={image} alt="Admin profile" className="size-full object-cover" />}
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(([label, value]) => (
          <article key={String(label)} className="rounded-2xl border border-[#E8D8C6] bg-white p-5">
            <p className="text-sm text-[#766762]">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-[#854653]">{value}</p>
          </article>
        ))}
      </div>

      <section className="grid gap-5 xl:grid-cols-2">
        <article className="rounded-2xl border border-[#E8D8C6] bg-white p-5">
          <h2 className="font-semibold text-[#493B38]">Booking status distribution</h2>
          {data.bookingStatuses.length ? (
            <div className="mt-5 space-y-3">
              {data.bookingStatuses.map((item) => (
                <div key={item.status} className="grid grid-cols-[8rem_1fr_2rem] items-center gap-3 text-sm">
                  <span>{item.status.replaceAll('_', ' ')}</span>
                  <div className="h-2.5 rounded bg-[#F3E9DC]">
                    <div className="h-2.5 rounded bg-[#A65D6A]" style={{ width: `${(item.count / max) * 100}%` }} />
                  </div>
                  <b className="text-right">{item.count}</b>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-[#766762]">No booking activity yet.</p>
          )}
        </article>

        <AdminMonthlyRevenueChart points={data.monthlyRevenue} currency={data.stats.currency} title="Monthly verified revenue · six months" />
      </section>

      <AdminAnalyticsDetails
        packages={data.popularPackages}
        awaiting={data.awaitingPayments}
        paymentStatuses={data.paymentStatusDistribution}
        currency={data.stats.currency}
      />

      <section className="overflow-hidden rounded-2xl border border-[#E8D8C6] bg-white">
        <div className="flex items-center justify-between p-5">
          <h2 className="font-semibold">Recent bookings</h2>
          <Link className="text-sm font-semibold text-[#854653]" href="/dashboard/admin/bookings">View all</Link>
        </div>
        {data.recentBookings.length ? (
          <div className="divide-y divide-[#F0E8E0]">
            {data.recentBookings.map((booking) => (
              <div key={booking.id} className="flex flex-wrap justify-between gap-3 px-5 py-3 text-sm">
                <span>{booking.bookingNumber} · {booking.customerName} · {booking.packageName} · {formatDate(booking.eventDate)}</span>
                <span className="font-medium text-[#854653]">{booking.status} / {booking.paymentStatus}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="p-5 text-sm text-[#766762]">No recent bookings.</p>
        )}
      </section>
    </div>
  );
}
