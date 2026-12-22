import type { CustomerDashboardData } from '@/services/customer-dashboard.service';
import { formatCurrencyMinor } from '@/utils/format';

export default function CustomerAnalyticsDetails({ data }: { data: CustomerDashboardData }) {
  const maxBookings = Math.max(1, ...data.bookingStatusDistribution.map((item) => item.count));
  const maxRevenue = Math.max(1, ...data.monthlyPaymentSummary.map((item) => item.revenueMinor));
  return <section className="grid gap-5 xl:grid-cols-2">
    <article className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-[#493B38]">Your booking statuses</h2>
      {data.bookingStatusDistribution.length ? data.bookingStatusDistribution.map((item) => <div key={item.status} className="mt-4 grid grid-cols-[7rem_1fr_2rem] items-center gap-3 text-sm"><span className="truncate text-[#766762]">{item.status.replaceAll('_', ' ')}</span><div className="h-2 rounded-full bg-[#F3E9DC]"><div className="h-2 rounded-full bg-[#A65D6A]" style={{ width: `${Math.max(3, 100 * item.count / maxBookings)}%` }}/></div><b className="text-[#493B38]">{item.count}</b></div>) : <p className="mt-4 text-sm text-[#766762]">Your booking activity will appear here.</p>}
      <div className="mt-5 flex flex-wrap gap-2">{data.paymentStatusDistribution.map((item) => <span key={item.status} className="rounded-full bg-[#FAF7F3] px-3 py-1.5 text-xs text-[#766762]">{item.status.replaceAll('_', ' ')}: <b>{item.count}</b></span>)}</div>
    </article>
    <article className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-[#493B38]">Verified payments · six months</h2>
      <div className="mt-5 flex h-40 items-end gap-3">{data.monthlyPaymentSummary.map((item) => <div key={`${item.year}-${item.month}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><div title={formatCurrencyMinor(item.revenueMinor, data.stats.currency)} className="w-full max-w-12 rounded-t bg-[#A65D6A]" style={{ height: `${item.revenueMinor ? Math.max(4, 100 * item.revenueMinor / maxRevenue) : 2}%` }}/><span className="text-xs text-[#766762]">{item.label}</span></div>)}</div>
    </article>
  </section>;
}
