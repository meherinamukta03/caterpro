'use client';

import { CalendarDays, LoaderCircle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { cancelCustomerBooking, getCustomerBookings, type CustomerBooking } from '@/services/customer-dashboard.service';
import { formatCurrencyMinor, formatDate } from '@/utils/format';

function StatusPill({ status }: { status: string }) {
  const palette: Record<string, string> = { PENDING: 'bg-amber-50 text-amber-800', CONFIRMED: 'bg-sky-50 text-sky-800', IN_PROGRESS: 'bg-violet-50 text-violet-800', COMPLETED: 'bg-green-50 text-green-800', CANCELLED: 'bg-stone-100 text-stone-700', REJECTED: 'bg-red-50 text-red-800', UNPAID: 'bg-amber-50 text-amber-800', PAID: 'bg-green-50 text-green-800', FAILED: 'bg-red-50 text-red-800' };
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${palette[status] ?? 'bg-stone-100 text-stone-700'}`}>{status.replaceAll('_', ' ')}</span>;
}

export default function CustomerBookingsPage() {
  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState<string | null>(null);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setBookings((await getCustomerBookings()).items); }
    catch { setError('We could not load your bookings. Please try again.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function cancel(booking: CustomerBooking) {
    if (!window.confirm(`Cancel booking ${booking.bookingNumber}? Only pending requests can be cancelled.`)) return;
    setCancelling(booking.id);
    try {
      await cancelCustomerBooking(booking.id);
      toast.success('Booking request cancelled.');
      await load();
    } catch (cause) {
      const message = (cause as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message;
      toast.error(message || 'Unable to cancel this booking.');
    } finally { setCancelling(null); }
  }

  if (loading) return <div className="space-y-4"><div className="h-9 w-56 animate-pulse rounded bg-[#E8D8C6]"/>{[1, 2, 3].map((item) => <div key={item} className="h-36 animate-pulse rounded-2xl bg-white"/>)}</div>;
  if (error) return <section className="rounded-3xl border border-[#E8D8C6] bg-white p-8 text-center"><p role="alert" className="text-sm text-[#854653]">{error}</p><button onClick={() => void load()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#854653] px-4 py-2.5 text-sm font-semibold text-white"><RefreshCw size={15}/>Try again</button></section>;

  return <div className="space-y-6"><header><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">Customer dashboard</p><h1 className="mt-2 text-3xl font-semibold text-[#493B38]">My Bookings</h1><p className="mt-2 text-sm text-[#766762]">Follow each request from submission through event completion.</p></header>
    {bookings.length === 0 ? <section className="rounded-3xl border border-[#E8D8C6] bg-white px-6 py-14 text-center"><span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#F3E9DC] text-[#854653]"><CalendarDays size={21}/></span><h2 className="mt-3 font-semibold text-[#493B38]">No bookings yet</h2><p className="mt-1 text-sm text-[#766762]">Your submitted booking requests will appear here.</p><Link href="/dashboard/customer/packages" className="mt-4 inline-flex rounded-xl bg-[#854653] px-4 py-2.5 text-sm font-semibold text-white">Explore packages</Link></section> : <div className="grid gap-4">{bookings.map((booking) => <article key={booking.id} className="rounded-2xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-medium text-[#84746E]">{booking.bookingNumber}</p><h2 className="mt-1 text-lg font-semibold text-[#493B38]">{booking.packageName}</h2></div><StatusPill status={booking.status}/></div><dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2 xl:grid-cols-4"><div><dt className="text-xs text-[#84746E]">Event date</dt><dd className="mt-1 font-medium text-[#493B38]">{formatDate(booking.event.date)}</dd></div><div><dt className="text-xs text-[#84746E]">Location</dt><dd className="mt-1 break-words font-medium text-[#493B38]">{booking.event.venue}</dd></div><div><dt className="text-xs text-[#84746E]">Guests</dt><dd className="mt-1 font-medium text-[#493B38]">{booking.event.guestCount}</dd></div><div><dt className="text-xs text-[#84746E]">Total booking amount</dt><dd className="mt-1 font-semibold text-[#854653]">{formatCurrencyMinor(booking.pricing.totalMinor, booking.pricing.currency)}</dd></div></dl><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0E8E0] pt-4"><div className="flex items-center gap-2 text-xs text-[#766762]">Payment <StatusPill status={booking.paymentStatus}/></div><div className="flex flex-wrap gap-2"><Link href={`/dashboard/customer/bookings/${booking.id}`} className="rounded-xl border border-[#D9B9B0] px-4 py-2 text-sm font-semibold text-[#854653] hover:bg-[#FAF7F3]">View details</Link>{booking.status === 'PENDING' && <button type="button" disabled={cancelling === booking.id} onClick={() => void cancel(booking)} className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-60">{cancelling === booking.id && <LoaderCircle size={14} className="animate-spin"/>}Cancel request</button>}</div></div></article>)}</div>}
  </div>;
}
