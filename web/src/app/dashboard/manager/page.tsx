'use client';

import { Banknote, BriefcaseBusiness, CalendarCheck, CheckCircle2, Clock3, ClipboardList, RefreshCw, Utensils } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { getMyProfile } from '@/services/profile.service';
import { getManagerDashboard, type ManagerDashboardData } from '@/services/manager.service';
import { formatCurrencyMinor, formatDate } from '@/utils/format';
import AdminAnalyticsDetails from '@/components/dashboard/AdminAnalyticsDetails';

export default function ManagerDashboardPage() {
  const [data, setData] = useState<ManagerDashboardData | null>(null);
  const [manager, setManager] = useState<{ name: string; businessName: string; image: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [dashboard, profile] = await Promise.all([getManagerDashboard(), getMyProfile()]);
      setData(dashboard); setManager({ name: profile.name, businessName: profile.businessName ?? '', image: profile.image });
    } catch { setError('We could not load manager dashboard data. Please try again.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (loading) return <div className="space-y-5"><div className="h-24 animate-pulse rounded-3xl bg-white"/><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-white"/>)}</div><div className="h-64 animate-pulse rounded-3xl bg-white"/></div>;
  if (error || !data) return <section className="rounded-3xl border border-[#E8D8C6] bg-white p-8 text-center"><p role="alert" className="text-sm text-[#854653]">{error || 'Dashboard unavailable.'}</p><button type="button" onClick={() => void load()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#854653] px-4 py-2.5 text-sm font-semibold text-white"><RefreshCw size={15}/>Try again</button></section>;

  const stats = [
    ['Total catering packages', data.stats.totalPackages, BriefcaseBusiness],
    ['Total booking requests', data.stats.totalBookingRequests, ClipboardList],
    ['Confirmed bookings', data.stats.confirmedBookings, CalendarCheck],
    ['Completed events', data.stats.completedEvents, Utensils],
    ['Total revenue received', formatCurrencyMinor(data.stats.totalRevenueMinor, data.stats.currency), Banknote],
    ['Completed events awaiting payment', data.stats.completedAwaitingPayment, Clock3],
  ] as const;
  const maxStatus = Math.max(1, ...data.bookingStatusDistribution.map((row) => row.count));
  const maxRevenue = Math.max(1, ...data.monthlyRevenue.map((row) => row.revenueMinor));
  const card = 'rounded-2xl border border-[#E8D8C6] bg-white p-5 shadow-sm';

  return <div className="space-y-7"><header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-7"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">Manager dashboard</p><h1 className="mt-2 text-2xl font-semibold text-[#493B38] sm:text-3xl">Welcome, {manager?.name || 'Manager'}</h1><p className="mt-2 text-sm text-[#766762]">{manager?.businessName || 'Add your business name in My Profile'} · Here is how your catering service is doing.</p></div><div className="flex size-14 items-center justify-center overflow-hidden rounded-full border-2 border-[#D9B9B0] bg-[#F3E9DC] text-lg font-semibold text-[#854653]">{manager?.image ? <img src={manager.image} alt="Manager profile" className="size-full object-cover"/> : manager?.name?.slice(0, 1).toUpperCase()}</div></header>

    <section aria-label="Manager statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{stats.map(([label, value, Icon]) => <article key={label} className={card}><span className="flex size-10 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#854653]"><Icon size={19}/></span><p className="mt-4 text-sm text-[#766762]">{label}</p><p className="mt-1 text-2xl font-semibold text-[#493B38]">{value}</p></article>)}</section>

    <section className="grid gap-5 xl:grid-cols-2"><article className={`${card} p-6`}><h2 className="text-lg font-semibold text-[#493B38]">Payment & Revenue Overview</h2><div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-[#FAF7F3] p-4"><p className="text-xs text-[#766762]">Revenue received</p><p className="mt-2 font-semibold text-[#854653]">{formatCurrencyMinor(data.stats.totalRevenueMinor, data.stats.currency)}</p></div><div className="rounded-xl bg-[#FAF7F3] p-4"><p className="text-xs text-[#766762]">Successful transactions</p><p className="mt-2 text-xl font-semibold text-[#493B38]">{data.stats.successfulTransactions}</p></div><div className="rounded-xl bg-[#FAF7F3] p-4"><p className="text-xs text-[#766762]">Pending payments</p><p className="mt-2 text-xl font-semibold text-[#493B38]">{data.stats.pendingPayments}</p></div></div><p className="mt-4 text-xs text-[#84746E]">Revenue includes only Stripe payments verified by the backend webhook.</p><Link href="/dashboard/manager/payments" className="mt-4 inline-block text-sm font-semibold text-[#854653] hover:underline">View payment details</Link></article>
      <article className={`${card} p-6`}><h2 className="text-lg font-semibold text-[#493B38]">Booking Status Distribution</h2>{data.bookingStatusDistribution.length ? <div className="mt-5 space-y-3">{data.bookingStatusDistribution.map((row) => <div key={row.status} className="grid grid-cols-[7.5rem_1fr_2rem] items-center gap-3 text-sm"><span className="truncate text-[#645652]">{row.status.replaceAll('_', ' ')}</span><div className="h-2.5 overflow-hidden rounded-full bg-[#F3E9DC]"><div className="h-full rounded-full bg-[#A65D6A]" style={{ width: `${(row.count / maxStatus) * 100}%` }}/></div><span className="text-right font-semibold text-[#493B38]">{row.count}</span></div>)}</div> : <p className="mt-8 text-center text-sm text-[#84746E]">Booking status data will appear when customers make requests.</p>}</article></section>

    <section className={`${card} p-6`}><h2 className="text-lg font-semibold text-[#493B38]">Monthly Revenue</h2><p className="mt-1 text-sm text-[#766762]">Verified Stripe transactions, by payment month.</p><div className="mt-5 flex h-44 items-end gap-2 overflow-x-auto border-b border-[#E8D8C6] pb-2">{data.monthlyRevenue.map((row) => <div key={`${row.year}-${row.month}`} className="flex h-full min-w-10 flex-1 flex-col items-center justify-end gap-2"><div title={formatCurrencyMinor(row.revenueMinor, data.stats.currency)} className="w-full max-w-12 rounded-t-lg bg-[#A65D6A]" style={{ height: `${row.revenueMinor ? Math.max(5, (row.revenueMinor / maxRevenue) * 100) : 2}%` }}/><span className="text-xs text-[#766762]">{row.label}</span></div>)}</div></section>

    <AdminAnalyticsDetails packages={data.popularPackages} awaiting={data.awaitingPayments} paymentStatuses={data.paymentStatusDistribution} currency={data.stats.currency}/><section className="grid gap-5 xl:grid-cols-2"><article className={`${card} overflow-hidden p-0`}><div className="flex items-center justify-between border-b border-[#E8D8C6] p-5"><h2 className="font-semibold text-[#493B38]">Recent Booking Requests</h2><Link href="/dashboard/manager/bookings" className="text-sm font-semibold text-[#854653]">View all</Link></div>{data.recentBookings.length ? <div className="divide-y divide-[#F0E8E0]">{data.recentBookings.slice(0, 5).map((booking) => <Link key={booking.id} href={`/dashboard/manager/bookings/${booking.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-[#FAF7F3]"><span><span className="block text-sm font-semibold text-[#493B38]">{booking.customerName} · {booking.packageName}</span><span className="mt-1 block text-xs text-[#84746E]">{formatDate(booking.eventDate)} · {booking.guestCount} guests</span></span><span className="rounded-full bg-[#F3E9DC] px-2.5 py-1 text-xs font-semibold text-[#854653]">{booking.status}</span></Link>)}</div> : <p className="px-5 py-10 text-center text-sm text-[#84746E]">No booking requests yet.</p>}</article>
      <article className={`${card} overflow-hidden p-0`}><div className="flex items-center justify-between border-b border-[#E8D8C6] p-5"><h2 className="font-semibold text-[#493B38]">Upcoming Events</h2><Link href="/dashboard/manager/events" className="text-sm font-semibold text-[#854653]">View schedule</Link></div>{data.upcomingEvents.length ? <div className="divide-y divide-[#F0E8E0]">{data.upcomingEvents.slice(0, 5).map((event) => <Link key={event.id} href={`/dashboard/manager/bookings/${event.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-[#FAF7F3]"><span><span className="block text-sm font-semibold text-[#493B38]">{event.eventName || event.customerName}</span><span className="mt-1 block text-xs text-[#84746E]">{formatDate(event.eventDate)} · {event.venue}</span></span><span className="text-xs font-semibold text-[#854653]">{event.guestCount} guests</span></Link>)}</div> : <p className="px-5 py-10 text-center text-sm text-[#84746E]">No upcoming events scheduled.</p>}</article></section>
  </div>;
}
