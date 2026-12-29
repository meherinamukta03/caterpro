'use client';

import { CalendarPlus, LoaderCircle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import {
  createCustomerBooking,
  type BookingEventType,
} from '@/services/customer-dashboard.service';
import { getPackages } from '@/services/package.service';
import { getMyProfile } from '@/services/profile.service';
import type { PackageSummary } from '@/types/domain';
import { formatCurrencyMinor } from '@/utils/format';

const EVENT_TYPES: ReadonlyArray<{ value: BookingEventType; label: string }> = [
  { value: 'WEDDING', label: 'Wedding' },
  { value: 'BIRTHDAY', label: 'Birthday' },
  { value: 'CORPORATE', label: 'Corporate Event' },
  { value: 'ANNIVERSARY', label: 'Anniversary' },
  { value: 'ENGAGEMENT', label: 'Engagement' },
  { value: 'FAMILY_GATHERING', label: 'Family Gathering' },
  { value: 'OTHER', label: 'Other' },
];

export default function CreateCustomerEventPage() {
  const router = useRouter();
  const [packages, setPackages] = useState<PackageSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    type: 'WEDDING' as BookingEventType,
    date: '',
    startTime: '18:00',
    guestCount: 50,
    venue: '',
    packageId: '',
    notes: '',
    contactName: '',
    email: '',
    phone: '',
  });

  const minDate = useMemo(() => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10), []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [pkgResult, profile] = await Promise.all([
        getPackages({ limit: 50, sort: 'newest' }),
        getMyProfile(),
      ]);
      setPackages(pkgResult.items);
      const firstPkg = pkgResult.items[0];
      setForm((current) => ({
        ...current,
        packageId: current.packageId || firstPkg?.id || '',
        guestCount: firstPkg ? Math.max(firstPkg.minGuests, current.guestCount) : current.guestCount,
        contactName: current.contactName || profile.name || '',
        email: current.email || profile.email || '',
        phone: current.phone || profile.phone || '',
      }));
    } catch {
      setLoadError('Unable to load available catering packages. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedPackage = useMemo(
    () => packages.find((pkg) => pkg.id === form.packageId) ?? null,
    [form.packageId, packages],
  );

  function updateField<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handlePackageChange(packageId: string) {
    const pkg = packages.find((item) => item.id === packageId);
    setForm((current) => ({
      ...current,
      packageId,
      guestCount: pkg
        ? Math.min(Math.max(current.guestCount || pkg.minGuests, pkg.minGuests), pkg.maxGuests || Number.MAX_SAFE_INTEGER)
        : current.guestCount,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim() || form.name.trim().length < 2) {
      toast.error('Please enter an event name (at least 2 characters).');
      return;
    }
    if (!form.date || form.date < minDate) {
      toast.error('Please choose a future event date.');
      return;
    }
    if (!form.startTime) {
      toast.error('Please select an event start time.');
      return;
    }
    if (!form.venue.trim() || form.venue.trim().length < 3) {
      toast.error('Please enter the event location or full address.');
      return;
    }
    if (!selectedPackage) {
      toast.error('Please select an available catering package.');
      return;
    }
    if (!Number.isInteger(form.guestCount) || form.guestCount <= 0) {
      toast.error('Number of guests must be a positive whole number.');
      return;
    }
    if (
      form.guestCount < selectedPackage.minGuests ||
      (selectedPackage.maxGuests && form.guestCount > selectedPackage.maxGuests)
    ) {
      toast.error(
        `Guest count for "${selectedPackage.name}" must be between ${selectedPackage.minGuests} and ${selectedPackage.maxGuests}.`,
      );
      return;
    }
    if (!form.phone.trim() || form.phone.trim().length < 8) {
      toast.error('Please provide a valid contact phone number (at least 8 characters).');
      return;
    }
    if (!form.contactName.trim() || !form.email.trim()) {
      toast.error('Contact name and email are required.');
      return;
    }

    setSubmitting(true);
    try {
      await createCustomerBooking({
        packageId: selectedPackage.id,
        event: {
          name: form.name.trim(),
          type: form.type,
          date: form.date,
          startTime: form.startTime,
          venue: form.venue.trim(),
          guestCount: Number(form.guestCount),
          notes: form.notes.trim() || undefined,
        },
        contact: {
          name: form.contactName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        },
      });
      toast.success('Event booking request submitted! The catering manager will review it shortly.');
      router.push('/dashboard/customer/events');
    } catch (cause) {
      const message = (
        cause as { response?: { data?: { error?: { message?: string } } } }
      ).response?.data?.error?.message;
      toast.error(message || 'Unable to submit your event booking request.');
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    'mt-1.5 w-full rounded-xl border border-[#D9C8B9] bg-white px-3.5 py-2.5 text-sm text-[#493B38] outline-none transition-colors focus:border-[#A65D6A]';

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-3xl bg-white" />
        <div className="h-[34rem] animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  if (loadError) {
    return (
      <section className="rounded-3xl border border-[#E8D8C6] bg-white p-8 text-center">
        <p role="alert" className="text-sm text-[#854653]">
          {loadError}
        </p>
        <button
          type="button"
          onClick={() => void loadData()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#854653] px-4 py-2.5 text-sm font-semibold text-white"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </section>
    );
  }

  if (packages.length === 0) {
    return (
      <section className="rounded-3xl border border-[#E8D8C6] bg-white p-8 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#F3E9DC] text-[#854653]">
          <CalendarPlus size={22} />
        </span>
        <h1 className="mt-4 text-xl font-semibold text-[#493B38]">No catering packages available</h1>
        <p className="mt-2 text-sm text-[#766762]">
          Please check back shortly or browse our public catalog for available packages.
        </p>
        <Link
          href="/dashboard/customer/packages"
          className="mt-5 inline-flex rounded-xl bg-[#854653] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Explore Catering Packages
        </Link>
      </section>
    );
  }

  const estimatedTotalMinor = selectedPackage
    ? Math.round(selectedPackage.pricePerPerson * 100) * Math.max(1, form.guestCount || 0)
    : 0;

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">
          Customer dashboard
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[#493B38] sm:text-3xl">Create Event</h1>
        <p className="mt-2 text-sm text-[#766762]">
          Submit your catering event details and select a package. Your request enters the manager
          review workflow as a Pending booking.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-8"
      >
        <section>
          <h2 className="text-lg font-semibold text-[#493B38]">Event Details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-[#493B38]">
              Event Name
              <input
                required
                minLength={2}
                maxLength={120}
                placeholder="e.g. Ayesha & Rahman Wedding Reception"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-medium text-[#493B38]">
              Event Type
              <select
                value={form.type}
                onChange={(e) => updateField('type', e.target.value as BookingEventType)}
                className={inputClass}
              >
                {EVENT_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-medium text-[#493B38]">
              Event Date
              <input
                required
                type="date"
                min={minDate}
                value={form.date}
                onChange={(e) => updateField('date', e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-medium text-[#493B38]">
              Event Time
              <input
                required
                type="time"
                value={form.startTime}
                onChange={(e) => updateField('startTime', e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-medium text-[#493B38] sm:col-span-2">
              Select Catering Package
              <select
                required
                value={form.packageId}
                onChange={(e) => handlePackageChange(e.target.value)}
                className={inputClass}
              >
                {packages.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.name} ({pkg.categoryName}) —{' '}
                    {formatCurrencyMinor(Math.round(pkg.pricePerPerson * 100), pkg.currency)}/guest ·{' '}
                    {pkg.minGuests}–{pkg.maxGuests} guests
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm font-medium text-[#493B38]">
              Number of Guests
              <input
                required
                type="number"
                min={selectedPackage?.minGuests ?? 1}
                max={selectedPackage?.maxGuests ?? 10000}
                value={form.guestCount}
                onChange={(e) => updateField('guestCount', Number(e.target.value))}
                className={inputClass}
              />
              {selectedPackage && (
                <span className="mt-1 block text-xs font-normal text-[#84746E]">
                  Package capacity: {selectedPackage.minGuests} to {selectedPackage.maxGuests} guests
                </span>
              )}
            </label>

            <label className="block text-sm font-medium text-[#493B38]">
              Contact Phone Number
              <input
                required
                type="tel"
                minLength={8}
                maxLength={30}
                placeholder="+880 1XXX-XXXXXX"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-medium text-[#493B38] sm:col-span-2">
              Event Location / Full Address
              <input
                required
                minLength={3}
                maxLength={300}
                placeholder="Street, venue name, city, and area"
                value={form.venue}
                onChange={(e) => updateField('venue', e.target.value)}
                className={inputClass}
              />
            </label>

            <label className="block text-sm font-medium text-[#493B38] sm:col-span-2">
              Additional Requirements / Special Instructions
              <textarea
                rows={3}
                maxLength={2000}
                placeholder="Dietary preferences, serving schedule, setup notes, or special requests…"
                value={form.notes}
                onChange={(e) => updateField('notes', e.target.value)}
                className={inputClass}
              />
            </label>
          </div>
        </section>

        {selectedPackage && (
          <aside className="rounded-2xl bg-[#F3E9DC] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A65D6A]">
                  Selected Package
                </p>
                <p className="mt-1 text-sm font-semibold text-[#493B38]">
                  {selectedPackage.name} ·{' '}
                  {formatCurrencyMinor(
                    Math.round(selectedPackage.pricePerPerson * 100),
                    selectedPackage.currency,
                  )}{' '}
                  per guest
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#645652]">Estimated total</p>
                <p className="text-lg font-semibold text-[#854653]">
                  {formatCurrencyMinor(estimatedTotalMinor, selectedPackage.currency)}
                </p>
              </div>
            </div>
            <p className="mt-2 text-xs leading-5 text-[#766762]">
              The backend calculates and locks the official total from the database package price.
              Payment is due in full via Stripe only after the manager marks your event Completed.
            </p>
          </aside>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Link
            href="/dashboard/customer/events"
            className="rounded-xl border border-[#D9B9B0] px-5 py-2.5 text-sm font-semibold text-[#854653] hover:bg-[#FAF7F3]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#854653] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6F3945] disabled:opacity-60"
          >
            {submitting && <LoaderCircle size={16} className="animate-spin" />}
            Submit Event Request
          </button>
        </div>
      </form>
    </div>
  );
}
