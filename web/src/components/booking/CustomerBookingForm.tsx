'use client';

import { LoaderCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import Link from 'next/link';
import { getPackageDetail } from '@/components/packages';
import { ROLE_DASHBOARD_HOME, ROLES, type Role } from '@/constants/roles';
import { getMyProfile } from '@/services/profile.service';
import { createCustomerBooking } from '@/services/customer-dashboard.service';
import type { PackageSummary } from '@/types/domain';
import { formatCurrencyMinor } from '@/utils/format';
import { useSession } from '@/lib/auth-client';

export function CustomerBookingForm({ packageId }: { packageId: string }) {
  const router = useRouter();
  const { data, isPending } = useSession();
  const [pkg, setPackage] = useState<PackageSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [profile, setProfile] = useState<{ name: string; email: string; phone: string } | null>(null);
  const [form, setForm] = useState({ name: '', type: 'OTHER' as 'WEDDING' | 'CORPORATE' | 'BIRTHDAY' | 'OTHER', date: '', startTime: '18:00', venue: '', guestCount: 50, notes: '', contactName: '', email: '', phone: '' });

  const rawRole = (data?.user as { role?: unknown } | undefined)?.role;
  const role: Role | null = ROLES.find((candidate) => candidate === rawRole) ?? null;
  const isNonCustomer = Boolean(data?.user && role && role !== 'CUSTOMER');

  useEffect(() => {
    if (!isPending && !data?.user) router.replace(`/login?callbackUrl=${encodeURIComponent(`/bookings/new?packageId=${packageId}`)}`);
  }, [data, isPending, packageId, router]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [detail, account] = await Promise.all([getPackageDetail(packageId), getMyProfile()]);
        const found: PackageSummary = {
          id: detail.id,
          name: detail.name,
          slug: detail.slug,
          summary: detail.summary,
          pricePerPerson: detail.pricePerPerson,
          currency: detail.currency,
          minGuests: detail.minGuests,
          maxGuests: detail.maxGuests,
          categoryName: detail.categoryName,
          imageUrl: detail.images[0]?.url ?? null,
          imageAlt: detail.images[0]?.alt ?? null,
          isFeatured: detail.isFeatured,
        };
        if (!active) return;
        setPackage(found);
        if (account) {
          setProfile({ name: account.name, email: account.email, phone: account.phone ?? '' });
          setForm((current) => ({ ...current, guestCount: found.minGuests ?? current.guestCount, contactName: account.name, email: account.email, phone: account.phone ?? '' }));
        }
      } catch { if (active) setPackage(null); }
      finally { if (active) setLoading(false); }
    }
    if (!isPending && data?.user && !isNonCustomer) void load();
    else if (!isPending && isNonCustomer) setLoading(false);
    return () => { active = false; };
  }, [data, isNonCustomer, isPending, packageId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pkg) return;
    if (form.guestCount < pkg.minGuests || (pkg.maxGuests && form.guestCount > pkg.maxGuests)) {
      toast.error(`Guest count must be at least ${pkg.minGuests}${pkg.maxGuests ? ` and no more than ${pkg.maxGuests}` : ''}.`); return;
    }
    setSubmitting(true);
    try {
      const booking = await createCustomerBooking({
        packageId,
        event: { name: form.name, type: form.type, date: form.date, startTime: form.startTime, venue: form.venue, guestCount: Number(form.guestCount), notes: form.notes },
        contact: { name: form.contactName, email: form.email, phone: form.phone },
      });
      toast.success('Booking request submitted. Payment is due after event completion.');
      router.replace(`/dashboard/customer/bookings/${booking.id}`);
    } catch (cause) {
      toast.error((cause as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || 'Unable to submit your booking request.');
    } finally { setSubmitting(false); }
  }

  const set = (field: keyof typeof form, value: string | number) => setForm((current) => ({ ...current, [field]: value }));
  const input = 'mt-1.5 w-full rounded-xl border border-[#D9C8B9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A65D6A]';
  if (isPending || loading) return <div className="mx-auto max-w-3xl space-y-4"><div className="h-10 w-56 animate-pulse rounded bg-[#E8D8C6]"/><div className="h-[38rem] animate-pulse rounded-3xl bg-white"/></div>;
  if (!data?.user) return <p className="mx-auto max-w-3xl py-10 text-center text-sm text-[#766762]">Redirecting to sign in…</p>;
  if (isNonCustomer && role) return (
    <section className="mx-auto my-10 max-w-3xl rounded-3xl border border-[#E8D8C6] bg-white p-8 text-center shadow-sm">
      <h1 className="text-xl font-semibold text-[#493B38]">Booking Restricted</h1>
      <p className="mt-2 text-sm text-[#766762]">
        {role === 'ADMIN'
          ? 'Admin accounts are not permitted to submit catering event bookings.'
          : 'Manager accounts cannot submit customer booking requests.'}
      </p>
      <Link href={ROLE_DASHBOARD_HOME[role]} className="mt-5 inline-flex rounded-xl bg-[#854653] px-5 py-2.5 text-sm font-semibold text-white">
        Go to dashboard
      </Link>
    </section>
  );
  if (!pkg) return <section className="mx-auto max-w-3xl rounded-3xl border border-[#E8D8C6] bg-white p-8 text-center"><h1 className="text-xl font-semibold text-[#493B38]">Package unavailable</h1><p className="mt-2 text-sm text-[#766762]">This package is not currently available for booking.</p></section>;

  const total = pkg.pricePerPerson * form.guestCount * 100;
  return <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-12"><header><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">Booking request</p><h1 className="mt-2 text-3xl font-semibold text-[#493B38]">Plan your event</h1><p className="mt-2 text-sm text-[#766762]">{pkg.name} · {formatCurrencyMinor(Math.round(pkg.pricePerPerson * 100), pkg.currency)} per person · minimum {pkg.minGuests} guests</p></header>
    <form onSubmit={submit} className="mt-6 space-y-6 rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-8"><section><h2 className="text-lg font-semibold text-[#493B38]">Event information</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">Event name<input required minLength={2} maxLength={120} value={form.name} onChange={(event) => set('name', event.target.value)} className={input}/></label><label className="block text-sm font-medium">Event type<select value={form.type} onChange={(event) => set('type', event.target.value)} className={input}><option value="WEDDING">Wedding</option><option value="CORPORATE">Corporate</option><option value="BIRTHDAY">Birthday</option><option value="OTHER">Other</option></select></label><label className="block text-sm font-medium">Event date<input required type="date" min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} value={form.date} onChange={(event) => set('date', event.target.value)} className={input}/></label><label className="block text-sm font-medium">Start time<input required type="time" value={form.startTime} onChange={(event) => set('startTime', event.target.value)} className={input}/></label><label className="block text-sm font-medium">Venue / address<input required minLength={3} maxLength={300} value={form.venue} onChange={(event) => set('venue', event.target.value)} className={input}/></label><label className="block text-sm font-medium">Number of guests<input required type="number" min={pkg.minGuests} max={pkg.maxGuests ?? undefined} value={form.guestCount} onChange={(event) => set('guestCount', Number(event.target.value))} className={input}/></label><label className="block text-sm font-medium sm:col-span-2">Special instructions<textarea rows={3} maxLength={2000} value={form.notes} onChange={(event) => set('notes', event.target.value)} className={input}/></label></div></section>
      <section className="border-t border-[#E8D8C6] pt-5"><h2 className="text-lg font-semibold text-[#493B38]">Contact information</h2><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">Contact name<input required value={form.contactName} onChange={(event) => set('contactName', event.target.value)} className={input}/></label><label className="block text-sm font-medium">Email<input required type="email" value={form.email} onChange={(event) => set('email', event.target.value)} className={input}/></label><label className="block text-sm font-medium">Phone<input required type="tel" minLength={8} value={form.phone} onChange={(event) => set('phone', event.target.value)} className={input}/></label></div>{profile?.phone === '' && <p className="mt-2 text-xs text-[#84746E]">Add a contact number so the caterer can reach you about your event.</p>}</section>
      <aside className="rounded-2xl bg-[#F3E9DC] p-4"><div className="flex items-center justify-between gap-3 text-sm"><span className="text-[#645652]">Estimated booking total</span><strong className="text-lg text-[#854653]">{formatCurrencyMinor(Math.round(total), pkg.currency)}</strong></div><p className="mt-2 text-xs leading-5 text-[#766762]">Estimate only. The server calculates and stores the final total from the active package price and guest count. Payment is due in full only after your event is completed.</p></aside>
      <button type="submit" disabled={submitting} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#854653] text-sm font-semibold text-white disabled:opacity-60">{submitting && <LoaderCircle size={17} className="animate-spin"/>}Submit booking request</button>
    </form></main>;
}
