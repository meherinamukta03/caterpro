'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import {
  changeAdminBookingStatus,
  getAdminBookings,
  getAdminUsers,
  reportAdminBookingIssue,
  resolveAdminBookingIssue,
  type AdminBooking,
  type AdminUser,
} from '@/services/admin.service';
import { formatCurrencyMinor, formatDate } from '@/utils/format';

const apiError = (error: unknown, fallback: string) =>
  (error as { response?: { data?: { error?: { message?: string } } } }).response?.data?.error?.message || fallback;

export default function AdminBookingsPage() {
  const [rows, setRows] = useState<AdminBooking[]>([]);
  const [managers, setManagers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [paymentStatus, setPayment] = useState('');
  const [managerId, setManager] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [issue, setIssue] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await getAdminBookings({
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(status ? { status } : {}),
        ...(paymentStatus ? { paymentStatus } : {}),
        ...(managerId ? { managerId } : {}),
        ...(fromDate ? { from: fromDate } : {}),
        ...(toDate ? { to: toDate } : {}),
        ...(issue ? { issue } : {}),
      }));
    } catch (error) {
      toast.error(apiError(error, 'Could not load bookings.'));
    } finally {
      setLoading(false);
    }
  }, [search, status, paymentStatus, managerId, fromDate, toDate, issue]);

  useEffect(() => {
    void getAdminUsers('MANAGER').then(setManagers).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
  }, [load]);

  async function runAction(id: string, action: () => Promise<unknown>, success: string, failure: string) {
    setBusyId(id);
    try {
      await action();
      toast.success(success);
      await load();
    } catch (error) {
      toast.error(apiError(error, failure));
    } finally {
      setBusyId(null);
    }
  }

  function reportIssue(booking: AdminBooking) {
    const reason = window.prompt(`Describe the issue with booking ${booking.bookingNumber}:`);
    if (reason === null) return;
    if (reason.trim().length < 5) {
      toast.error('Describe the issue in at least 5 characters.');
      return;
    }
    void runAction(booking.id, () => reportAdminBookingIssue(booking.id, reason.trim()), 'Booking issue reported.', 'Could not report issue.');
  }

  function resolveIssue(booking: AdminBooking) {
    const resolution = window.prompt(`How was the issue with ${booking.bookingNumber} resolved?`);
    if (resolution === null) return;
    if (resolution.trim().length < 5) {
      toast.error('Describe the resolution in at least 5 characters.');
      return;
    }
    void runAction(booking.id, () => resolveAdminBookingIssue(booking.id, resolution.trim()), 'Booking issue resolved.', 'Could not resolve issue.');
  }

  function updateStatus(booking: AdminBooking, next: 'CONFIRMED' | 'REJECTED' | 'CANCELLED') {
    if (!window.confirm(`Change ${booking.bookingNumber} from ${booking.status} to ${next}?`)) return;
    void runAction(booking.id, () => changeAdminBookingStatus(booking.id, next), `Booking marked ${next.toLowerCase()}.`, 'Could not update booking status.');
  }

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold text-[#493B38]">Manage Bookings</h1>
        <p className="mt-1 text-sm text-[#766762]">Platform-wide booking review, issue handling, and fraudulent activity control. Admins cannot create new bookings.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        <input aria-label="Search customer" className="rounded-xl border border-[#E8D8C6] bg-white px-3 py-2 text-sm" placeholder="Customer name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Booking status" className="rounded-xl border border-[#E8D8C6] bg-white px-3 py-2 text-sm" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All booking statuses</option>
          {['PENDING', 'CONFIRMED', 'PREPARATION', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED'].map((x) => <option key={x}>{x}</option>)}
        </select>
        <select aria-label="Payment status" className="rounded-xl border border-[#E8D8C6] bg-white px-3 py-2 text-sm" value={paymentStatus} onChange={(e) => setPayment(e.target.value)}>
          <option value="">All payment statuses</option>
          {['UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED'].map((x) => <option key={x}>{x}</option>)}
        </select>
        <select aria-label="Manager" className="rounded-xl border border-[#E8D8C6] bg-white px-3 py-2 text-sm" value={managerId} onChange={(e) => setManager(e.target.value)}>
          <option value="">All managers</option>
          {managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <input type="date" aria-label="Event date from" title="Event date from" className="rounded-xl border border-[#E8D8C6] bg-white px-3 py-2 text-sm" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        <input type="date" aria-label="Event date to" title="Event date to" className="rounded-xl border border-[#E8D8C6] bg-white px-3 py-2 text-sm" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        <select aria-label="Issue status" className="rounded-xl border border-[#E8D8C6] bg-white px-3 py-2 text-sm" value={issue} onChange={(e) => setIssue(e.target.value)}>
          <option value="">All issues</option>
          <option value="open">Open issues</option>
          <option value="resolved">Resolved issues</option>
        </select>
      </div>

      {loading ? (
        <p className="rounded-xl bg-white p-5 text-sm text-[#766762]">Loading bookings…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-[#E8D8C6] bg-white p-8 text-center text-sm text-[#766762]">No bookings match these filters.</p>
      ) : (
        <div className="space-y-3">
          {rows.map((b) => (
            <details key={b.id} className="rounded-2xl border border-[#E8D8C6] bg-white p-4">
              <summary className="cursor-pointer list-none">
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
                  <b>{b.bookingNumber} · {b.customerName}</b>
                  <span>{b.packageName}</span>
                  <span>{formatDate(b.eventDate)} · {b.venue}</span>
                  <span>{b.status} / {b.paymentStatus}{b.issueReport?.status === 'OPEN' ? ' · ISSUE OPEN' : ''}</span>
                </div>
              </summary>
              <div className="mt-4 grid gap-2 border-t border-[#F0E8E0] pt-3 text-sm sm:grid-cols-3">
                <p>Customer email: {b.customerEmail}</p>
                <p>Guests: {b.guestCount}</p>
                <p>Total: {formatCurrencyMinor(b.totalMinor, b.currency)}</p>
                <p>Manager: {managers.find((m) => m.id === b.managerId)?.name || 'Unassigned'}</p>
                <p>Event: {b.eventName}</p>
                <p>Booking ID: <code>{b.id}</code></p>
              </div>
              {b.issueReport && (
                <div className="mt-3 rounded-xl bg-[#FAF7F3] p-3 text-sm">
                  <p><strong>Issue ({b.issueReport.status}):</strong> {b.issueReport.reason}</p>
                  {b.issueReport.resolution && <p className="mt-1 text-[#766762]"><strong>Resolution:</strong> {b.issueReport.resolution}</p>}
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-2 border-t border-[#F0E8E0] pt-3">
                {b.issueReport?.status === 'OPEN' ? (
                  <button type="button" disabled={busyId === b.id} onClick={() => resolveIssue(b)} className="rounded-lg bg-[#854653] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">Resolve issue</button>
                ) : (
                  <button type="button" disabled={busyId === b.id} onClick={() => reportIssue(b)} className="rounded-lg border border-[#E8D8C6] px-3 py-1.5 text-xs font-semibold text-[#854653] disabled:opacity-60">Report issue</button>
                )}
                {b.status === 'PENDING' && (
                  <button type="button" disabled={busyId === b.id} onClick={() => updateStatus(b, 'REJECTED')} className="rounded-lg border border-[#E8D8C6] px-3 py-1.5 text-xs font-semibold text-[#854653] disabled:opacity-60">Reject booking</button>
                )}
                {['CONFIRMED', 'PREPARATION', 'IN_PROGRESS'].includes(b.status) && (
                  <button type="button" disabled={busyId === b.id} onClick={() => updateStatus(b, 'CANCELLED')} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 disabled:opacity-60">Cancel booking</button>
                )}
              </div>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
