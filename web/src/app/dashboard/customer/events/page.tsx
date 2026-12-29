'use client';

import { CalendarCheck, CalendarPlus, Clock3, MapPin, RefreshCw, Users } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { getCustomerBookings, type CustomerBooking } from '@/services/customer-dashboard.service';
import { formatDate } from '@/utils/format';

const EVENT_TYPE_LABELS: Record<string, string> = {
  WEDDING: 'Wedding',
  BIRTHDAY: 'Birthday',
  CORPORATE: 'Corporate Event',
  ANNIVERSARY: 'Anniversary',
  ENGAGEMENT: 'Engagement',
  FAMILY_GATHERING: 'Family Gathering',
  OTHER: 'Other',
};

function StatusBadge({ status }: { status: string }) {
  const palette: Record<string, string> = {
    PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
    CONFIRMED: 'bg-sky-50 text-sky-800 border-sky-200',
    PREPARATION: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    IN_PROGRESS: 'bg-violet-50 text-violet-800 border-violet-200',
    COMPLETED: 'bg-green-50 text-green-800 border-green-200',
    CANCELLED: 'bg-stone-100 text-stone-700 border-stone-200',
    REJECTED: 'bg-red-50 text-red-800 border-red-200',
    UNPAID: 'bg-amber-50 text-amber-800 border-amber-200',
    PAID: 'bg-green-50 text-green-800 border-green-200',
    FAILED: 'bg-red-50 text-red-800 border-red-200',
    REFUNDED: 'bg-stone-100 text-stone-700 border-stone-200',
  };
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        palette[status] ?? 'border-stone-200 bg-stone-100 text-stone-700'
      }`}
    >
      {status.replaceAll('_', ' ')}
    </span>
  );
}

export default function CustomerEventsPage() {
  const [events, setEvents] = useState<CustomerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getCustomerBookings(1);
      setEvents(response.items);
    } catch {
      setError('We could not load your events. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-3xl bg-white" />
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-44 animate-pulse rounded-2xl bg-white" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <section className="rounded-3xl border border-[#E8D8C6] bg-white p-8 text-center">
        <p role="alert" className="text-sm text-[#854653]">
          {error}
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#854653] px-4 py-2.5 text-sm font-semibold text-white"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">
            Customer dashboard
          </p>
          <h1 className="mt-2 text-2xl font-semibold text-[#493B38] sm:text-3xl">My Events</h1>
          <p className="mt-2 text-sm text-[#766762]">
            Track your catering events from initial request through service completion.
          </p>
        </div>
        <Link
          href="/dashboard/customer/events/create"
          className="inline-flex items-center gap-2 rounded-xl bg-[#854653] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#6F3945]"
        >
          <CalendarPlus size={16} />
          Create Event
        </Link>
      </header>

      {events.length === 0 ? (
        <section className="rounded-3xl border border-[#E8D8C6] bg-white px-6 py-14 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#F3E9DC] text-[#854653]">
            <CalendarCheck size={22} />
          </span>
          <h2 className="mt-3 text-lg font-semibold text-[#493B38]">No events yet</h2>
          <p className="mt-1 text-sm text-[#766762]">
            Create your first catering event request and a manager will review it shortly.
          </p>
          <Link
            href="/dashboard/customer/events/create"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#854653] px-5 py-2.5 text-sm font-semibold text-white"
          >
            <CalendarPlus size={16} />
            Create Event
          </Link>
        </section>
      ) : (
        <div className="grid gap-4">
          {events.map((booking) => (
            <article
              key={booking.id}
              className="rounded-2xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#84746E]">
                    <span>{booking.bookingNumber}</span>
                    <span>·</span>
                    <span className="font-medium text-[#A65D6A]">
                      {EVENT_TYPE_LABELS[booking.event.type] ?? booking.event.type.replaceAll('_', ' ')}
                    </span>
                    <span>·</span>
                    <span>Submitted {formatDate(booking.createdAt)}</span>
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-[#493B38]">{booking.event.name}</h2>
                  <p className="mt-0.5 text-sm text-[#645652]">Package: {booking.packageName}</p>
                </div>
                <StatusBadge status={booking.status} />
              </div>

              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-start gap-2">
                  <CalendarCheck size={16} className="mt-0.5 shrink-0 text-[#A65D6A]" />
                  <div>
                    <dt className="text-xs text-[#84746E]">Event Date</dt>
                    <dd className="font-medium text-[#493B38]">{formatDate(booking.event.date)}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Clock3 size={16} className="mt-0.5 shrink-0 text-[#A65D6A]" />
                  <div>
                    <dt className="text-xs text-[#84746E]">Event Time</dt>
                    <dd className="font-medium text-[#493B38]">{booking.event.startTime}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <Users size={16} className="mt-0.5 shrink-0 text-[#A65D6A]" />
                  <div>
                    <dt className="text-xs text-[#84746E]">Guests</dt>
                    <dd className="font-medium text-[#493B38]">{booking.event.guestCount}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-[#A65D6A]" />
                  <div className="min-w-0">
                    <dt className="text-xs text-[#84746E]">Location</dt>
                    <dd className="break-words font-medium text-[#493B38]">{booking.event.venue}</dd>
                  </div>
                </div>
              </dl>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#F0E8E0] pt-4">
                <div className="flex items-center gap-2 text-xs text-[#766762]">
                  <span>Payment Status:</span>
                  <StatusBadge status={booking.paymentStatus} />
                </div>
                <Link
                  href={`/dashboard/customer/bookings/${booking.id}`}
                  className="rounded-xl border border-[#D9B9B0] px-4 py-2 text-sm font-semibold text-[#854653] transition-colors hover:bg-[#FAF7F3]"
                >
                  View Details
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
