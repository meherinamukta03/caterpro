'use client';

import { CalendarDays, CheckCircle2, CircleDollarSign, Clock3, RefreshCw, UtensilsCrossed } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import type { CustomerDashboardData } from '@/services/customer-dashboard.service';
import { getCustomerDashboard } from '@/services/customer-dashboard.service';
import { formatCurrencyMinor, formatDate } from '@/utils/format';
import CustomerAnalyticsDetails from '@/components/dashboard/CustomerAnalyticsDetails';

const cards = [
  { key: 'totalBookings', label: 'Total bookings', icon: CalendarDays },
  { key: 'pendingRequests', label: 'Pending requests', icon: Clock3 },
  { key: 'confirmedBookings', label: 'Confirmed bookings', icon: CheckCircle2 },
  { key: 'completedEvents', label: 'Completed events', icon: UtensilsCrossed },
] as const;

function Status({ value }: { value: string }) {
  const colors: Record<string, string> = { PENDING: 'bg-amber-50 text-amber-800', CONFIRMED: 'bg-blue-50 text-blue-800', IN_PROGRESS: 'bg-violet-50 text-violet-800', COMPLETED: 'bg-green-50 text-green-800', CANCELLED: 'bg-stone-100 text-stone-700', REJECTED: 'bg-red-50 text-red-800', PAID: 'bg-green-50 text-green-800', UNPAID: 'bg-amber-50 text-amber-800', FAILED: 'bg-red-50 text-red-800', REFUNDED: 'bg-slate-100 text-slate-700', PENDING_PAYMENT: 'bg-amber-50 text-amber-800' };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${colors[value] ?? 'bg-stone-100 text-stone-700'}`}>{value.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}</span>;
}

export default function CustomerDashboardPage() {
  const [data, setData] = useState<CustomerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  async function load() {
    setLoading(true); setError('');
    try { setData(await getCustomerDashboard()); }
    catch { setError('We could not load your dashboard. Please try again.'); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  if (loading) return <div className="space-y-6"><div className="h-9 w-64 animate-pulse rounded-lg bg-[#E8D8C6]"/><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-white"/>)}</div><div className="h-72 animate-pulse rounded-2xl bg-white"/></div>;
  if (error || !data) return <section className="rounded-3xl border border-[#E8D8C6] bg-white p-8 text-center"><p role="alert" className="text-sm text-[#854653]">{error || 'Dashboard unavailable.'}</p><button onClick={() => void load()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#854653] px-4 py-2.5 text-sm font-semibold text-white"><RefreshCw size={15}/>Try again</button></section>;

  const valueFor = (key: typeof cards[number]['key']) => data.stats[key];
  return <div className="space-y-7">
    <header><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">Customer dashboard</p><h1 className="mt-2 text-3xl font-semibold text-[#493B38]">Dashboard Overview</h1><p className="mt-2 text-sm text-[#766762]">A quick look at your catering events and bookings.</p></header>
    <section aria-label="Booking summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map(({ key, label, icon: Icon }) => <article key={key} className="rounded-2xl border border-[#E8D8C6] bg-white p-5 shadow-sm"><span className="flex size-10 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#854653]"><Icon size={19}/></span><p className="mt-4 text-sm text-[#766762]">{label}</p><p className="mt-1 text-3xl font-semibold text-[#493B38]">{valueFor(key)}</p></article>)}
      <article className="rounded-2xl border border-[#E8D8C6] bg-white p-5 shadow-sm"><span className="flex size-10 items-center justify-center rounded-xl bg-[#F3E9DC] text-[#854653]"><CircleDollarSign size={19}/></span><p className="mt-4 text-sm text-[#766762]">Total amount paid</p><p className="mt-1 text-2xl font-semibold text-[#493B38]">{formatCurrencyMinor(data.stats.totalAmountPaidMinor, data.stats.currency)}</p></article>
    </section>
    <CustomerAnalyticsDetails data={data}/>
    <section className="overflow-hidden rounded-3xl border border-[#E8D8C6] bg-white shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8D8C6] px-5 py-5 sm:px-7"><div><h2 className="text-lg font-semibold text-[#493B38]">Recent Bookings</h2><p className="mt-1 text-sm text-[#766762]">Your latest event requests and their progress.</p></div><Link href="/dashboard/customer/bookings" className="rounded-xl border border-[#D9B9B0] px-4 py-2 text-sm font-semibold text-[#854653] hover:bg-[#FAF7F3]">All bookings</Link></div>
      {data.recentBookings.length === 0 ? <div className="px-6 py-14 text-center"><span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#F3E9DC] text-[#854653]"><CalendarDays size={21}/></span><h3 className="mt-3 font-semibold text-[#493B38]">No bookings yet</h3><p className="mt-1 text-sm text-[#766762]">Browse our catering packages to plan your next event.</p><Link href="/dashboard/customer/packages" className="mt-4 inline-flex rounded-xl bg-[#854653] px-4 py-2.5 text-sm font-semibold text-white">Explore packages</Link></div> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#FAF7F3] text-xs uppercase tracking-wide text-[#766762]"><tr><th className="px-6 py-3">Package</th><th className="px-4 py-3">Event date</th><th className="px-4 py-3">Guests</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Booking</th><th className="px-4 py-3">Payment</th><th className="px-6 py-3">Details</th></tr></thead><tbody className="divide-y divide-[#F0E8E0]">{data.recentBookings.map((booking) => <tr key={booking.id} className="text-[#493B38]"><td className="px-6 py-4 font-medium">{booking.packageName}<span className="mt-1 block text-xs text-[#84746E]">{booking.bookingNumber}</span></td><td className="px-4 py-4">{formatDate(booking.eventDate)}</td><td className="px-4 py-4">{booking.guestCount}</td><td className="px-4 py-4">{formatCurrencyMinor(booking.totalMinor, booking.currency)}</td><td className="px-4 py-4"><Status value={booking.status}/></td><td className="px-4 py-4"><Status value={booking.paymentStatus}/></td><td className="px-6 py-4"><Link href={`/dashboard/customer/bookings/${booking.id}`} className="font-semibold text-[#854653] hover:underline">View details</Link></td></tr>)}</tbody></table></div>}</section>
  </div>;
}
