'use client';

import { CreditCard, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { getCustomerPayments, type CustomerPayment } from '@/services/customer-dashboard.service';
import { formatCurrencyMinor, formatDate } from '@/utils/format';

function PaymentStatus({ status }: { status: string }) {
  const palette: Record<string, string> = { PAID: 'bg-green-50 text-green-800', PENDING: 'bg-amber-50 text-amber-800', FAILED: 'bg-red-50 text-red-800', REFUNDED: 'bg-slate-100 text-slate-700', UNPAID: 'bg-amber-50 text-amber-800' };
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${palette[status] ?? 'bg-stone-100 text-stone-700'}`}>{status}</span>;
}

export default function CustomerPaymentsPage() {
  const [payments, setPayments] = useState<CustomerPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setPayments(await getCustomerPayments()); }
    catch { setError('We could not load your payment history. Please try again.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment') === 'success') toast.info('Stripe is confirming your payment. Your history will update after server verification.');
    if (params.get('payment') === 'cancelled') toast.info('Checkout was cancelled. No payment was made.');
  }, []);

  if (loading) return <div className="space-y-4"><div className="h-9 w-60 animate-pulse rounded bg-[#E8D8C6]"/>{[1, 2].map((item) => <div key={item} className="h-24 animate-pulse rounded-2xl bg-white"/>)}</div>;
  if (error) return <section className="rounded-3xl border border-[#E8D8C6] bg-white p-8 text-center"><p role="alert" className="text-sm text-[#854653]">{error}</p><button type="button" onClick={() => void load()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#854653] px-4 py-2.5 text-sm font-semibold text-white"><RefreshCw size={15}/>Try again</button></section>;

  return <div className="space-y-6"><header><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">Customer dashboard</p><h1 className="mt-2 text-3xl font-semibold text-[#493B38]">Payment History</h1><p className="mt-2 text-sm text-[#766762]">Payments are collected in full through Stripe only after an event is completed.</p></header>
    {payments.length === 0 ? <section className="rounded-3xl border border-[#E8D8C6] bg-white px-6 py-14 text-center"><span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#F3E9DC] text-[#854653]"><CreditCard size={21}/></span><h2 className="mt-3 font-semibold text-[#493B38]">No payments yet</h2><p className="mt-1 text-sm text-[#766762]">A full payment becomes available once your event is marked completed.</p><Link href="/dashboard/customer/bookings" className="mt-4 inline-flex rounded-xl border border-[#D9B9B0] px-4 py-2.5 text-sm font-semibold text-[#854653]">View my bookings</Link></section> : <div className="space-y-3">{payments.map((payment) => <article key={payment.id} className="rounded-2xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-[#84746E]">{payment.bookingNumber || 'Booking'}</p><h2 className="mt-1 font-semibold text-[#493B38]">{payment.packageName}</h2></div><PaymentStatus status={payment.status}/></div><dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4"><div><dt className="text-xs text-[#84746E]">Amount</dt><dd className="mt-1 font-semibold text-[#854653]">{formatCurrencyMinor(payment.amountMinor, payment.currency.toUpperCase())}</dd></div><div><dt className="text-xs text-[#84746E]">Payment method</dt><dd className="mt-1 text-[#493B38]">{payment.provider || 'Stripe'}</dd></div><div><dt className="text-xs text-[#84746E]">Transaction ID</dt><dd className="mt-1 break-all font-mono text-xs text-[#493B38]">{payment.transactionId || 'Awaiting Stripe verification'}</dd></div><div><dt className="text-xs text-[#84746E]">Paid at</dt><dd className="mt-1 text-[#493B38]">{payment.paidAt ? formatDate(payment.paidAt, { dateStyle: 'medium', timeStyle: 'short' }) : '—'}</dd></div></dl><div className="mt-4 border-t border-[#F0E8E0] pt-3"><Link href={`/dashboard/customer/bookings/${payment.bookingId}`} className="text-sm font-semibold text-[#854653] hover:underline">View booking</Link></div></article>)}</div>}
  </div>;
}
