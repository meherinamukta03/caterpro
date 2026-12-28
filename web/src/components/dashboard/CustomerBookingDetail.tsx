'use client';

import { ArrowLeft, Check, Clock3, LoaderCircle, MapPin, Users } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { cancelCustomerBooking, createStripeCheckout, getCustomerBooking, type CustomerBooking } from '@/services/customer-dashboard.service';
import { formatCurrencyMinor, formatDate } from '@/utils/format';

const progress = ['PENDING', 'CONFIRMED', 'PREPARATION', 'IN_PROGRESS', 'COMPLETED'];
const labels: Record<string, string> = { PENDING: 'Pending', CONFIRMED: 'Confirmed', PREPARATION: 'Preparation', IN_PROGRESS: 'In progress', COMPLETED: 'Completed', CANCELLED: 'Cancelled', REJECTED: 'Rejected' };

export function CustomerBookingDetail({ id }: { id: string }) {
  const [booking, setBooking] = useState<CustomerBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setBooking(await getCustomerBooking(id)); }
    catch (cause) {
      const status = (cause as { response?: { status?: number } }).response?.status;
      setError(status === 404 ? 'This booking was not found or does not belong to your account.' : 'We could not load this booking. Please try again.');
    } finally { setLoading(false); }
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  async function cancel() {
    if (!booking || !window.confirm(`Cancel booking ${booking.bookingNumber}?`)) return;
    setBusy(true);
    try { await cancelCustomerBooking(booking.id); toast.success('Booking request cancelled.'); await load(); }
    catch (cause) { toast.error((cause as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || 'Unable to cancel this booking.'); }
    finally { setBusy(false); }
  }

  async function pay() {
    if (!booking) return;
    setBusy(true);
    try { const { checkoutUrl } = await createStripeCheckout(booking.id); window.location.assign(checkoutUrl); }
    catch (cause) { toast.error((cause as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || 'Unable to start Stripe Checkout.'); }
    finally { setBusy(false); }
  }

  if (loading) return <div className="space-y-4"><div className="h-8 w-60 animate-pulse rounded bg-[#E8D8C6]"/><div className="h-96 animate-pulse rounded-3xl bg-white"/></div>;
  if (error || !booking) return <section className="rounded-3xl border border-[#E8D8C6] bg-white p-8 text-center"><p role="alert" className="text-sm text-[#854653]">{error || 'Booking unavailable.'}</p><Link href="/dashboard/customer/bookings" className="mt-4 inline-flex items-center gap-2 font-semibold text-[#854653]"><ArrowLeft size={16}/>Back to bookings</Link></section>;

  const stepIndex = progress.indexOf(booking.status);
  return <div className="space-y-6"><Link href="/dashboard/customer/bookings" className="inline-flex items-center gap-2 text-sm font-semibold text-[#854653] hover:underline"><ArrowLeft size={16}/>Back to my bookings</Link><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">{booking.bookingNumber}</p><h1 className="mt-2 text-3xl font-semibold text-[#493B38]">Booking Details</h1><p className="mt-2 text-sm text-[#766762]">{booking.packageName}</p></div><span className="rounded-full bg-[#F3E9DC] px-3 py-1.5 text-sm font-semibold text-[#854653]">{labels[booking.status] ?? booking.status}</span></header>
    <section className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-7"><h2 className="text-lg font-semibold text-[#493B38]">Event Progress</h2>{stepIndex >= 0 ? <ol className="mt-6 grid gap-4 sm:grid-cols-5">{progress.map((step, index) => { const reached = index <= stepIndex; const entry = booking.timeline.find((item) => item.status === step); return <li key={step} className="flex items-start gap-3 sm:flex-col"><span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${reached ? 'bg-[#854653] text-white' : 'bg-[#F3E9DC] text-[#84746E]'}`}>{reached ? <Check size={17}/> : <Clock3 size={16}/>}</span><div><p className={`text-sm font-semibold ${reached ? 'text-[#493B38]' : 'text-[#84746E]'}`}>{labels[step]}</p>{entry && <p className="mt-1 text-xs text-[#84746E]">{formatDate(entry.at)}</p>}</div></li>; })}</ol> : <p className="mt-4 text-sm text-[#854653]">{labels[booking.status]}. {booking.timeline.at(-1)?.note}</p>}</section>
    <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]"><section className="space-y-6"><article className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-7"><h2 className="text-lg font-semibold text-[#493B38]">Catering Package</h2><p className="mt-2 font-medium text-[#854653]">{booking.package?.name ?? booking.packageName}</p><p className="mt-2 text-sm leading-6 text-[#766762]">{booking.package?.description || booking.package?.summary}</p>{booking.package?.menus?.length ? <div className="mt-5"><h3 className="text-sm font-semibold text-[#493B38]">Included Menu Items</h3><ul className="mt-2 grid gap-2 sm:grid-cols-2">{booking.package.menus.flatMap((menu) => menu.items.map((item, index) => <li key={`${menu.title}-${index}`} className="rounded-xl bg-[#FAF7F3] px-3 py-2 text-sm"><span className="font-medium text-[#493B38]">{item.name}</span>{item.description && <span className="mt-1 block text-xs text-[#766762]">{item.description}</span>}</li>))}</ul></div> : null}{booking.package?.inclusions?.length ? <p className="mt-4 text-sm text-[#645652]">Included: {booking.package.inclusions.join(', ')}</p> : null}</article>
      <article className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-7"><h2 className="text-lg font-semibold text-[#493B38]">Event Information</h2><dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-xs text-[#84746E]">Event</dt><dd className="mt-1 font-medium text-[#493B38]">{booking.event.name} · {booking.event.type}</dd></div><div><dt className="text-xs text-[#84746E]">Event date and time</dt><dd className="mt-1 font-medium text-[#493B38]">{formatDate(booking.event.date)} at {booking.event.startTime}</dd></div><div><dt className="text-xs text-[#84746E]">Location</dt><dd className="mt-1 flex items-start gap-1 font-medium text-[#493B38]"><MapPin size={15} className="mt-0.5 shrink-0 text-[#A65D6A]"/>{booking.event.venue}</dd></div><div><dt className="text-xs text-[#84746E]">Guest count</dt><dd className="mt-1 flex items-center gap-1 font-medium text-[#493B38]"><Users size={15} className="text-[#A65D6A]"/>{booking.event.guestCount}</dd></div></dl>{booking.event.notes && <p className="mt-4 rounded-xl bg-[#FAF7F3] p-3 text-sm text-[#645652]"><strong>Special instructions:</strong> {booking.event.notes}</p>}</article></section>
      <aside className="space-y-6"><section className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-7"><h2 className="text-lg font-semibold text-[#493B38]">Booking Amount</h2><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-4"><dt className="text-[#766762]">Price per person</dt><dd className="font-medium text-[#493B38]">{formatCurrencyMinor(booking.pricing.unitPriceMinor, booking.pricing.currency)}</dd></div><div className="flex justify-between gap-4"><dt className="text-[#766762]">Guests</dt><dd className="font-medium text-[#493B38]">{booking.event.guestCount}</dd></div><div className="border-t border-[#E8D8C6] pt-3 flex justify-between gap-4"><dt className="font-semibold text-[#493B38]">Total</dt><dd className="font-semibold text-[#854653]">{formatCurrencyMinor(booking.pricing.totalMinor, booking.pricing.currency)}</dd></div></dl><p className="mt-4 rounded-xl bg-[#F3E9DC] p-3 text-xs leading-5 text-[#645652]">Payment is due in full after the event is marked completed. No advance payment is required.</p>{booking.status === 'COMPLETED' && !['PAID', 'REFUNDED'].includes(booking.paymentStatus) ? <button type="button" onClick={() => void pay()} disabled={busy} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#854653] text-sm font-semibold text-white disabled:opacity-60">{busy && <LoaderCircle size={15} className="animate-spin"/>}{booking.paymentStatus === 'FAILED' ? 'Retry payment with Stripe' : 'Pay Now with Stripe'}</button> : null}{booking.paymentStatus === 'PAID' && <Link href="/dashboard/customer/payments" className="mt-4 inline-block text-sm font-semibold text-[#854653] hover:underline">View payment history</Link>}</section>
      <section className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-7"><h2 className="text-lg font-semibold text-[#493B38]">Payment Information</h2><p className="mt-3 text-sm text-[#766762]">Payment status: <strong className="text-[#493B38]">{booking.paymentStatus}</strong></p><p className="mt-2 text-xs leading-5 text-[#84746E]">Payments are collected using Stripe Checkout only after your completed event.</p></section>
      {booking.status === 'PENDING' && <button type="button" onClick={() => void cancel()} disabled={busy} className="w-full rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700 disabled:opacity-60">Cancel pending request</button>}</aside></div>
  </div>;
}
