'use client';

import { RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { deleteManagedPackage, getManagerApiErrorMessage, getManagedPackages, type ManagedPackage } from '@/services/manager.service';
import { formatCurrencyMinor } from '@/utils/format';

export default function ManagerPackagesPage() {
  const [items, setItems] = useState<ManagedPackage[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      setItems(await getManagedPackages());
    } catch (err) {
      const message = getManagerApiErrorMessage(err, 'loading your packages');
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function remove(pkg: ManagedPackage) {
    if (!window.confirm(`Delete “${pkg.name}”? It will be removed from public listings and new booking options. Existing bookings and their package details will remain intact.`)) return;
    setDeletingId(pkg.id);
    try {
      await deleteManagedPackage(pkg.id);
      toast.success('Package deleted. Existing bookings are preserved.');
      await load();
    } catch (err) {
      toast.error(getManagerApiErrorMessage(err, 'deleting this package'));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-[#493B38]">Manage Packages</h1>
          <p className="mt-1 text-sm text-[#766762]">Create, update, and delete your own catering offers and menus.</p>
        </div>
        <Link href="/dashboard/manager/packages/add" className="rounded-xl bg-[#854653] px-4 py-2.5 text-sm font-semibold text-white">Add package</Link>
      </header>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-[#E8D8C6] bg-white p-4 text-sm text-[#854653]">
          <span>{error}</span>
          <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 font-semibold">
            <RefreshCw className="size-3.5" /> Retry
          </button>
        </div>
      )}

      {busy ? (
        <p className="rounded-2xl bg-white p-6 text-sm text-[#766762]">Loading packages…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-[#E8D8C6] bg-white p-8 text-center text-sm text-[#766762]">You have not added a package yet.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((p) => (
            <article key={p.id} className="overflow-hidden rounded-2xl border border-[#E8D8C6] bg-white shadow-sm">
              {p.images[0]?.url && <img src={p.images[0].url} alt={p.images[0].alt ?? ''} className="h-44 w-full object-cover" />}
              <div className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-[#493B38]">{p.name}</h2>
                    <p className="text-sm text-[#766762]">{p.categoryName} · {formatCurrencyMinor(p.basePriceMinor, p.currency)} per person</p>
                  </div>
                  <span className="rounded-full bg-[#F3E9DC] px-2.5 py-1 text-xs font-semibold text-[#854653]">{p.approvalStatus}</span>
                </div>
                <p className="text-sm text-[#766762]">{p.summary}</p>
                <p className="text-xs text-[#766762]">{p.capacity.minGuests}–{p.capacity.maxGuests} guests · {p.availability.isActive ? 'Active' : 'Inactive'}</p>
                {p.approvalStatus === 'PENDING' && (
                  <p className="rounded-xl bg-[#FAF7F3] px-3 py-2 text-xs text-[#854653]">
                    Awaiting Admin approval before appearing in public listings.
                  </p>
                )}
                {p.approvalStatus === 'REJECTED' && (
                  <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                    Rejected by Admin. Edit and resubmit for approval.
                  </p>
                )}
                <details className="text-sm">
                  <summary className="cursor-pointer font-medium text-[#854653]">View included menu</summary>
                  <ul className="mt-2 list-inside list-disc text-[#766762]">
                    {p.menus.flatMap((m) => m.items).map((item, index) => (
                      <li key={index}>
                        {item.name} <span className="text-xs">({item.foodCategory})</span>{item.description ? ` — ${item.description}` : ''}
                      </li>
                    ))}
                  </ul>
                </details>
                <div className="flex gap-3 border-t border-[#F0E8E0] pt-3">
                  <Link className="text-sm font-semibold text-[#854653]" href={`/dashboard/manager/packages/${p.id}/edit`}>Edit</Link>
                  <button
                    type="button"
                    disabled={deletingId === p.id}
                    onClick={() => void remove(p)}
                    className="text-sm font-semibold text-[#A65D6A] disabled:opacity-60"
                  >
                    {deletingId === p.id ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
