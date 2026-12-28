'use client';

import { isAxiosError } from 'axios';
import { RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import {
  deleteAdminPackage,
  getAdminPackages,
  restoreAdminPackage,
  updateAdminPackage,
  type AdminPackage,
  type AdminPackageFilter,
} from '@/services/admin.service';
import { formatCurrencyMinor, formatDate } from '@/utils/format';

const apiError = (error: unknown, fallback: string) => {
  const message = isAxiosError(error)
    ? (error.response?.data as { error?: { message?: string } } | undefined)?.error?.message
    : undefined;
  return message || fallback;
};

export default function AdminPackagesPage() {
  const [rows, setRows] = useState<AdminPackage[]>([]);
  const [search, setSearch] = useState('');
  const [approvalStatus, setApprovalStatus] = useState('');
  const [visibility, setVisibility] = useState('');
  const [state, setState] = useState<'active' | 'archived' | 'all'>('active');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', summary: '', basePriceMinor: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filter: AdminPackageFilter = {
        ...(search.trim() ? { search: search.trim() } : {}),
        ...(approvalStatus ? { approvalStatus } : {}),
        ...(visibility ? { visibility: visibility as AdminPackageFilter['visibility'] } : {}),
        state,
      };
      setRows(await getAdminPackages(filter));
    } catch (err) {
      const message = apiError(err, 'Could not load packages.');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [search, approvalStatus, visibility, state]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
  }, [load]);

  async function runAction(id: string, action: () => Promise<void>, success: string, failure: string) {
    setBusyId(id);
    try {
      await action();
      toast.success(success);
      await load();
    } catch (err) {
      toast.error(apiError(err, failure));
    } finally {
      setBusyId(null);
    }
  }

  async function toggleVisibility(pkg: AdminPackage) {
    await runAction(
      pkg.id,
      async () => {
        // The API converts this to a dotted 'availability.isActive' update so
        // blackout dates and weekly schedules are preserved.
        await updateAdminPackage(pkg.id, { availability: { isActive: !pkg.isVisible } });
      },
      pkg.isVisible ? 'Package hidden from public listings.' : 'Package made visible.',
      'Could not update package visibility.',
    );
  }

  async function setApproval(pkg: AdminPackage, status: 'APPROVED' | 'REJECTED' | 'PENDING') {
    if (status === 'REJECTED' && !window.confirm(`Reject “${pkg.name}”? It will be removed from public listings until approved again.`)) return;
    await runAction(
      pkg.id,
      async () => { await updateAdminPackage(pkg.id, { approvalStatus: status }); },
      `Package ${status.toLowerCase()}.`,
      'Could not update approval status.',
    );
  }

  function startEdit(pkg: AdminPackage) {
    setEditingId(pkg.id);
    setForm({
      name: pkg.name,
      summary: pkg.summary,
      basePriceMinor: String(pkg.basePriceMinor / 100),
    });
  }

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault();
    if (!editingId) return;
    const price = Number(form.basePriceMinor);
    if (!Number.isFinite(price) || price < 0) {
      toast.error('Enter a valid non-negative price.');
      return;
    }
    await runAction(
      editingId,
      async () => {
        await updateAdminPackage(editingId, {
          name: form.name.trim(),
          summary: form.summary.trim(),
          basePriceMinor: Math.round(price * 100),
        });
      },
      'Package updated.',
      'Could not update package.',
    );
    setEditingId(null);
  }

  async function toggleFeatured(pkg: AdminPackage) {
    await runAction(
      pkg.id,
      async () => { await updateAdminPackage(pkg.id, { isFeatured: !pkg.isFeatured }); },
      pkg.isFeatured ? 'Removed from homepage featured packages.' : 'Added to homepage featured packages.',
      'Could not update featured status.',
    );
  }

  async function archive(pkg: AdminPackage) {
    if (!window.confirm(`Archive “${pkg.name}”? It will disappear from public listings and new booking options, while existing bookings stay intact.`)) return;
    await runAction(
      pkg.id,
      () => deleteAdminPackage(pkg.id),
      'Package archived.',
      'Could not archive package.',
    );
  }

  async function restore(pkg: AdminPackage) {
    if (!window.confirm(`Restore “${pkg.name}” to the platform listings?`)) return;
    await runAction(
      pkg.id,
      () => restoreAdminPackage(pkg.id),
      'Package restored.',
      'Could not restore package.',
    );
  }

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold text-[#493B38]">Manage Packages</h1>
        <p className="mt-1 text-sm text-[#766762]">Review platform listings, approve offers, control visibility, and archive or restore packages.</p>
      </header>

      <div className="grid gap-3 rounded-2xl border border-[#E8D8C6] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input
          aria-label="Search packages"
          className="rounded-xl border border-[#E8D8C6] px-3 py-2 text-sm outline-none focus:border-[#A65D6A]"
          placeholder="Search name or summary"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Filter by approval status"
          className="rounded-xl border border-[#E8D8C6] bg-white px-3 py-2 text-sm outline-none focus:border-[#A65D6A]"
          value={approvalStatus}
          onChange={(e) => setApprovalStatus(e.target.value)}
        >
          <option value="">All approvals</option>
          <option value="APPROVED">Approved</option>
          <option value="PENDING">Pending</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select
          aria-label="Filter by visibility"
          className="rounded-xl border border-[#E8D8C6] bg-white px-3 py-2 text-sm outline-none focus:border-[#A65D6A]"
          value={visibility}
          onChange={(e) => setVisibility(e.target.value)}
        >
          <option value="">All visibility</option>
          <option value="visible">Visible</option>
          <option value="hidden">Hidden</option>
        </select>
        <select
          aria-label="Filter by archive state"
          className="rounded-xl border border-[#E8D8C6] bg-white px-3 py-2 text-sm outline-none focus:border-[#A65D6A]"
          value={state}
          onChange={(e) => setState(e.target.value as 'active' | 'archived' | 'all')}
        >
          <option value="active">Active packages</option>
          <option value="archived">Archived packages</option>
          <option value="all">All packages</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-[#E8D8C6] bg-white p-4 text-sm text-[#854653]">
          <span>{error}</span>
          <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 font-semibold">
            <RefreshCw className="size-3.5" /> Retry
          </button>
        </div>
      )}

      {loading ? (
        <p className="rounded-xl bg-white p-5 text-sm text-[#766762]">Loading packages…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-xl border border-[#E8D8C6] bg-white p-8 text-center text-sm text-[#766762]">No packages match these filters.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((p) => (
            <article key={p.id} className={`overflow-hidden rounded-2xl border border-[#E8D8C6] bg-white ${p.deletedAt ? 'opacity-90' : ''}`}>
              {p.images[0]?.url && <img src={p.images[0].url} alt={p.images[0].alt ?? ''} className="h-40 w-full object-cover" />}
              <div className="space-y-3 p-5">
                <div className="flex justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-[#493B38]">{p.name}</h2>
                    <p className="text-sm text-[#766762]">{p.categoryName} · {p.businessName || p.managerName}</p>
                  </div>
                  <span className="h-fit rounded-full bg-[#F3E9DC] px-2 py-1 text-xs font-semibold text-[#854653]">
                    {p.deletedAt ? 'Archived' : `${p.approvalStatus} · ${p.isVisible ? 'Visible' : 'Hidden'}${p.isFeatured ? ' · Featured' : ''}`}
                  </span>
                </div>
                <p className="text-sm text-[#766762]">
                  {formatCurrencyMinor(p.basePriceMinor, p.currency)} {p.pricing?.type === 'FIXED' ? 'fixed' : 'per person'} · {p.capacity.minGuests}–{p.capacity.maxGuests} guests
                </p>
                {p.deletedAt && <p className="text-xs text-[#854653]">Archived on {formatDate(p.deletedAt)}</p>}

                <details className="text-sm">
                  <summary className="cursor-pointer font-medium text-[#854653]">Complete package details & menu</summary>
                  <p className="mt-2 text-[#766762]">{p.summary} {p.description}</p>
                  <dl className="mt-2 grid grid-cols-2 gap-1 text-xs text-[#766762]">
                    <div><dt className="font-semibold">Lead time</dt><dd>{p.leadTimeHours ?? 0} hours</dd></div>
                    <div><dt className="font-semibold">Service areas</dt><dd>{p.serviceAreas?.join(', ') || 'Not specified'}</dd></div>
                    <div><dt className="font-semibold">Inclusions</dt><dd>{p.inclusions?.join(', ') || 'None listed'}</dd></div>
                    <div><dt className="font-semibold">Exclusions</dt><dd>{p.exclusions?.join(', ') || 'None listed'}</dd></div>
                  </dl>
                  {p.menus.length ? p.menus.map((m) => (
                    <div key={m.title} className="mt-2">
                      <b>{m.title}</b>
                      <ul className="list-inside list-disc text-[#766762]">
                        {m.items.map((item, index) => (
                          <li key={`${m.title}-${index}`}>
                            {item.name}{item.foodCategory ? ` (${item.foodCategory})` : ''}{item.description ? ` — ${item.description}` : ''}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )) : <p className="mt-2 text-xs text-[#766762]">No menu items listed.</p>}
                </details>

                {editingId === p.id ? (
                  <form onSubmit={(e) => void saveEdit(e)} className="space-y-2 rounded-xl bg-[#FAF7F3] p-3 text-sm">
                    <label className="block">Package name
                      <input required minLength={2} maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border border-[#E8D8C6] bg-white px-2 py-1.5" />
                    </label>
                    <label className="block">Short summary
                      <textarea required minLength={10} maxLength={300} rows={2} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className="mt-1 w-full rounded-lg border border-[#E8D8C6] bg-white px-2 py-1.5" />
                    </label>
                    <label className="block">Price ({p.currency})
                      <input required type="number" min="0" step="0.01" value={form.basePriceMinor} onChange={(e) => setForm({ ...form, basePriceMinor: e.target.value })} className="mt-1 w-full rounded-lg border border-[#E8D8C6] bg-white px-2 py-1.5" />
                    </label>
                    <div className="flex gap-2">
                      <button type="submit" disabled={busyId === p.id} className="rounded-lg bg-[#854653] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">Save</button>
                      <button type="button" onClick={() => setEditingId(null)} className="rounded-lg border border-[#E8D8C6] px-3 py-1.5 text-xs font-semibold text-[#854653]">Cancel</button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-wrap gap-2 border-t border-[#F0E8E0] pt-3">
                    {p.deletedAt ? (
                      <button disabled={busyId === p.id} onClick={() => void restore(p)} className="rounded-lg bg-[#854653] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">Restore</button>
                    ) : (
                      <>
                        <button disabled={busyId === p.id} onClick={() => startEdit(p)} className="rounded-lg border border-[#E8D8C6] px-3 py-2 text-xs font-semibold text-[#854653] disabled:opacity-60">Edit info</button>
                        <button disabled={busyId === p.id} onClick={() => void toggleVisibility(p)} className="rounded-lg bg-[#854653] px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">{p.isVisible ? 'Hide' : 'Make visible'}</button>
                        <button disabled={busyId === p.id} onClick={() => void toggleFeatured(p)} className="rounded-lg border border-[#E8D8C6] px-3 py-2 text-xs font-semibold text-[#854653] disabled:opacity-60">{p.isFeatured ? 'Remove featured' : 'Feature on homepage'}</button>
                        {p.approvalStatus !== 'APPROVED' && (
                          <button disabled={busyId === p.id} onClick={() => void setApproval(p, 'APPROVED')} className="rounded-lg border border-[#E8D8C6] px-3 py-2 text-xs font-semibold text-[#854653] disabled:opacity-60">Approve</button>
                        )}
                        {p.approvalStatus !== 'REJECTED' && (
                          <button disabled={busyId === p.id} onClick={() => void setApproval(p, 'REJECTED')} className="rounded-lg border border-[#E8D8C6] px-3 py-2 text-xs font-semibold text-[#854653] disabled:opacity-60">Reject</button>
                        )}
                        <button disabled={busyId === p.id} onClick={() => void archive(p)} className="rounded-lg border border-[#E8D8C6] px-3 py-2 text-xs font-semibold text-[#854653] disabled:opacity-60">Archive</button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
