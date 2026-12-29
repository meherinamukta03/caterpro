'use client';

import { CalendarCheck, Clock3, LoaderCircle, Mail, MapPin, Phone, RefreshCw, Users } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import {
  changeManagerBookingStatus,
  getManagerApiErrorMessage,
  getManagerEvents,
  type ManagerBooking,
} from '@/services/manager.service';
import { formatCurrencyMinor, formatDate } from '@/utils/format';

type Group = 'pending' | 'upcoming' | 'ongoing' | 'completed';

const labels: Record<Group, string> = {
  pending: 'Pending',
  upcoming: 'Upcoming',
  ongoing: 'Ongoing',
  completed: 'Completed',
};

const EVENT_TYPE_LABELS: Record<string, string> = {
  WEDDING: 'Wedding',
  BIRTHDAY: 'Birthday',
  CORPORATE: 'Corporate Event',
  ANNIVERSARY: 'Anniversary',
  ENGAGEMENT: 'Engagement',
  FAMILY_GATHERING: 'Family Gathering',
  OTHER: 'Other',
};

export default function ManagerEventsPage() {
  const [group, setGroup] = useState<Group>('pending');
  const [rows, setRows] = useState<ManagerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await getManagerEvents(group));
    } catch (cause) {
      const msg = getManagerApiErrorMessage(cause, 'loading events');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [group]);

  useEffect(() => {
    void load();
  }, [load]);

  async function advance(
    booking: ManagerBooking,
    status: 'CONFIRMED' | 'REJECTED' | 'PREPARATION' | 'IN_PROGRESS' | 'COMPLETED',
  ) {
    if (status === 'REJECTED' && !window.confirm(`Reject event request "${booking.eventName || booking.packageName}"?`)) {
      return;
    }
    setBusyId(booking.id);
    try {
      await changeManagerBookingStatus(booking.id, status);
      const messages: Record<typeof status, string> = {
        CONFIRMED: 'Event confirmed and moved to Upcoming.',
        REJECTED: 'Event request rejected.',
        PREPARATION: 'Event moved to preparation.',
        IN_PROGRESS: 'Event marked in progress (Ongoing).',
        COMPLETED: 'Event completed. Customer payment is now available.',
      };
      toast.success(messages[status]);
      await load();
    } catch (cause) {
      toast.error(getManagerApiErrorMessage(cause, 'updating event status'));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-5">
      <header className="rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A65D6A]">
          Manager dashboard
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-[#493B38] sm:text-3xl">Manage Events</h1>
        <p className="mt-1 text-sm text-[#766762]">
          Review pending customer event requests and track preparation through completion.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(labels) as Group[]).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroup(g)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              group === g
                ? 'bg-[#854653] text-white'
                : 'bg-white text-[#645652] ring-1 ring-[#E8D8C6] hover:bg-[#FAF7F3]'
            }`}
          >
            {labels[g]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {[1, 2].map((item) => (
            <div key={item} className="h-60 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-[#E8D8C6] bg-white p-8 text-center">
          <p role="alert" className="text-sm text-[#854653]">
            {error}
          </p>
          <button
            type="button"
            onClick={() => void load()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#854653] px-4 py-2 text-sm font-semibold text-white"
          >
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-[#E8D8C6] bg-white p-8 text-center text-sm text-[#766762]">
          No {labels[group].toLowerCase()} events.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((b) => {
            const busy = busyId === b.id;
            const eventTypeLabel =
              EVENT_TYPE_LABELS[b.eventType] ?? b.eventType?.replaceAll('_', ' ') ?? 'Event';

            return (
              <article
                key={b.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E8D8C6] bg-white p-5 shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#84746E]">
                        {b.bookingNumber} · <span className="text-[#A65D6A]">{eventTypeLabel}</span>
                      </p>
                      <h2 className="mt-1 text-lg font-semibold text-[#493B38]">
                        {b.eventName || b.packageName}
                      </h2>
                      <p className="mt-0.5 text-sm text-[#645652]">
                        Customer: <strong className="font-medium text-[#493B38]">{b.customerName}</strong>
                      </p>
                      <p className="text-sm text-[#766762]">Package: {b.packageName}</p>
                    </div>
                    <span className="h-fit shrink-0 rounded-full bg-[#F3E9DC] px-3 py-1 text-xs font-semibold text-[#854653]">
                      {b.status.replaceAll('_', ' ')}
                    </span>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-start gap-2">
                      <CalendarCheck size={15} className="mt-0.5 shrink-0 text-[#A65D6A]" />
                      <div>
                        <dt className="text-xs text-[#84746E]">Event date</dt>
                        <dd className="font-medium text-[#493B38]">{formatDate(b.eventDate)}</dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Clock3 size={15} className="mt-0.5 shrink-0 text-[#A65D6A]" />
                      <div>
                        <dt className="text-xs text-[#84746E]">Event time</dt>
                        <dd className="font-medium text-[#493B38]">{b.eventTime || '—'}</dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Users size={15} className="mt-0.5 shrink-0 text-[#A65D6A]" />
                      <div>
                        <dt className="text-xs text-[#84746E]">Number of guests</dt>
                        <dd className="font-medium text-[#493B38]">{b.guestCount}</dd>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <MapPin size={15} className="mt-0.5 shrink-0 text-[#A65D6A]" />
                      <div className="min-w-0">
                        <dt className="text-xs text-[#84746E]">Location</dt>
                        <dd className="break-words font-medium text-[#493B38]">{b.venue}</dd>
                      </div>
                    </div>
                  </dl>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 rounded-xl bg-[#FAF7F3] px-3 py-2 text-xs text-[#645652]">
                    {b.customerEmail && (
                      <span className="inline-flex items-center gap-1.5">
                        <Mail size={13} className="text-[#854653]" />
                        {b.customerEmail}
                      </span>
                    )}
                    {b.customerPhone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone size={13} className="text-[#854653]" />
                        {b.customerPhone}
                      </span>
                    )}
                    <span className="ml-auto font-semibold text-[#854653]">
                      {formatCurrencyMinor(b.totalMinor, b.currency)}
                    </span>
                  </div>

                  {b.notes && (
                    <p className="mt-3 rounded-xl border border-[#EFE5DA] bg-[#FFFEFC] px-3 py-2 text-xs leading-5 text-[#645652]">
                      <span className="font-semibold text-[#493B38]">Special instructions: </span>
                      {b.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0E8E0] pt-4">
                  <Link
                    href={`/dashboard/manager/bookings/${b.id}`}
                    className="rounded-lg border border-[#D9B9B0] px-3 py-2 text-xs font-semibold text-[#854653] hover:bg-[#FAF7F3]"
                  >
                    View Details
                  </Link>

                  <div className="flex flex-wrap gap-2">
                    {b.status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void advance(b, 'CONFIRMED')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#854653] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                        >
                          {busy && <LoaderCircle size={13} className="animate-spin" />}
                          Confirm
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void advance(b, 'REJECTED')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {b.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void advance(b, 'PREPARATION')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#854653] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        {busy && <LoaderCircle size={13} className="animate-spin" />}
                        Start preparation
                      </button>
                    )}

                    {b.status === 'PREPARATION' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void advance(b, 'IN_PROGRESS')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#854653] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        {busy && <LoaderCircle size={13} className="animate-spin" />}
                        Mark in progress
                      </button>
                    )}

                    {b.status === 'IN_PROGRESS' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void advance(b, 'COMPLETED')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#854653] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60"
                      >
                        {busy && <LoaderCircle size={13} className="animate-spin" />}
                        Mark completed
                      </button>
                    )}

                    {group === 'completed' && (
                      <span className="self-center text-xs font-medium text-[#766762]">
                        Payment status: {b.paymentStatus}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
