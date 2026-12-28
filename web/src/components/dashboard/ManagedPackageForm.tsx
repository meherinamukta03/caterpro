'use client';

import { LoaderCircle, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import {
  createManagedPackage,
  getManagedPackage,
  getManagerApiErrorMessage,
  updateManagedPackage,
  type ManagedMenuItem,
  type ManagedPackageInput,
} from '@/services/manager.service';
import { getCategoryApiErrorMessage, getPublicCategories } from '@/services/package.service';
import type { PublicCategory } from '@/types/domain';

const field =
  'w-full rounded-xl border border-[#E8D8C6] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#A65D6A]';
const labelClass = 'space-y-1.5 text-sm font-medium text-[#493B38]';
const emptyItem = (): ManagedMenuItem => ({
  name: '',
  description: '',
  imageUrl: '',
  foodCategory: 'Main Course',
});

interface PackageFormState {
  name: string;
  summary: string;
  description: string;
  categoryId: string;
  categoryName: string;
  image: string;
  price: string;
  min: string;
  max: string;
  lead: string;
  inclusions: string;
  serviceAreas: string;
  items: ManagedMenuItem[];
}

const INITIAL_FORM: PackageFormState = {
  name: '',
  summary: '',
  description: '',
  categoryId: '',
  categoryName: '',
  image: '',
  price: '',
  min: '10',
  max: '200',
  lead: '24',
  inclusions: '',
  serviceAreas: '',
  items: [emptyItem()],
};

type CategoryStatus = 'loading' | 'ready' | 'error';

export default function ManagedPackageForm({ packageId }: { packageId?: string }) {
  const router = useRouter();

  // Categories come from GET /api/categories (MongoDB), never hardcoded.
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [categoryStatus, setCategoryStatus] = useState<CategoryStatus>('loading');
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categoryRetry, setCategoryRetry] = useState(0);

  const [packageLoading, setPackageLoading] = useState(Boolean(packageId));
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [form, setForm] = useState<PackageFormState>(INITIAL_FORM);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadCategories() {
      setCategoryStatus('loading');
      setCategoryError(null);

      try {
        const rows = await getPublicCategories(controller.signal);
        if (!active) return;
        setCategories(rows);
        setCategoryStatus('ready');
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        setCategories([]);
        setCategoryError(getCategoryApiErrorMessage(error));
        setCategoryStatus('error');
      }
    }

    void loadCategories();

    return () => {
      active = false;
      controller.abort();
    };
  }, [categoryRetry]);

  useEffect(() => {
    if (!packageId) return;
    let active = true;

    async function loadPackage() {
      setPackageLoading(true);
      try {
        const pkg = await getManagedPackage(packageId!);
        if (!active) return;
        setForm({
          name: pkg.name,
          summary: pkg.summary,
          description: pkg.description,
          categoryId: pkg.categoryId,
          categoryName: pkg.categoryName,
          image: pkg.images[0]?.url || '',
          price: String(pkg.basePriceMinor / 100),
          min: String(pkg.capacity.minGuests),
          max: String(pkg.capacity.maxGuests),
          lead: String(pkg.leadTimeHours),
          inclusions: pkg.inclusions.join('\n'),
          serviceAreas: pkg.serviceAreas.join(', '),
          items: pkg.menus
            .flatMap((menu) => menu.items)
            .map((item) => ({
              name: item.name,
              description: item.description,
              imageUrl: item.imageUrl,
              foodCategory: item.foodCategory,
            })),
        });
      } catch (error) {
        if (!active) return;
        toast.error(getManagerApiErrorMessage(error, 'package details'));
      } finally {
        if (active) setPackageLoading(false);
      }
    }

    void loadPackage();

    return () => {
      active = false;
    };
  }, [packageId]);

  const set = (key: keyof PackageFormState, value: string) =>
    setForm((previous) => ({ ...previous, [key]: value }));

  function renderCategoryField() {
    const selectedCategoryIsMissing =
      Boolean(form.categoryId) && !categories.some((category) => category.id === form.categoryId);

    return (
      <label className={`${labelClass} sm:col-span-2`} htmlFor="package-category">
        Catering category <span className="text-[#854653]">*</span>

        {categoryStatus === 'loading' ? (
          <div
            role="status"
            aria-live="polite"
            className={`${field} flex items-center gap-2 text-[#766762]`}
          >
            <LoaderCircle className="size-4 animate-spin text-[#854653]" aria-hidden="true" />
            Loading categories…
          </div>
        ) : categoryStatus === 'error' ? (
          <div
            role="alert"
            className="rounded-xl border border-[#E8D8C6] bg-[#FAF7F3] p-3 text-sm font-normal text-[#493B38]"
          >
            <p className="font-semibold text-[#854653]">Could not load categories</p>
            <p className="mt-1 text-[#766762]">{categoryError}</p>
            <button
              type="button"
              onClick={() => setCategoryRetry((value) => value + 1)}
              className="mt-2 inline-flex items-center gap-1.5 font-semibold text-[#854653] underline-offset-4 hover:underline"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </button>
          </div>
        ) : categories.length === 0 ? (
          <div
            role="status"
            className="rounded-xl border border-[#E8D8C6] bg-[#FAF7F3] p-3 text-sm font-normal leading-6 text-[#766762]"
          >
            No catering categories are available yet. An Admin needs to create them under{' '}
            <span className="font-semibold text-[#493B38]">Admin → Manage Categories</span> before
            you can add a package.
          </div>
        ) : (
          <>
            <select
              id="package-category"
              className={field}
              value={form.categoryId}
              onChange={(event) => set('categoryId', event.target.value)}
              required
              disabled={saving}
            >
              <option value="">Choose a catering category</option>
              {selectedCategoryIsMissing ? (
                <option value={form.categoryId}>
                  {form.categoryName || 'Current category'} (no longer available)
                </option>
              ) : null}
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <span className="block text-xs font-normal text-[#766762]">
              Categories are managed by Admins and appear here automatically.
            </span>
          </>
        )}
      </label>
    );
  }

  /** Mirrors the API's createPackageSchema so invalid values are reported by field before posting. */
  function validateForm(): string | null {
    if (categoryStatus !== 'ready' || categories.length === 0) {
      return 'Categories are not available. Wait for them to load or ask an Admin to create them.';
    }
    if (!form.categoryId) return 'Please select a catering category.';
    if (form.name.trim().length < 2 || form.name.trim().length > 120) {
      return 'Package name must be between 2 and 120 characters.';
    }
    if (form.summary.trim().length < 10 || form.summary.trim().length > 300) {
      return 'Short summary must be between 10 and 300 characters.';
    }
    if (!form.description.trim()) return 'Description is required.';
    if (form.image.trim()) {
      try {
        new URL(form.image.trim());
      } catch {
        return 'Cover image must be a valid URL (for example, https://example.com/photo.jpg).';
      }
    }
    const price = Number(form.price);
    const minGuests = Number(form.min);
    const maxGuests = Number(form.max);
    const lead = form.lead.trim() === '' ? 0 : Number(form.lead);

    if (!Number.isFinite(price) || price <= 0) {
      return 'Per person price must be greater than 0.';
    }
    if (!Number.isInteger(minGuests) || !Number.isInteger(maxGuests) || minGuests < 1 || maxGuests < 1) {
      return 'Minimum and maximum guests must be whole numbers of at least 1.';
    }
    if (minGuests > maxGuests) {
      return 'Minimum guests cannot exceed maximum guests.';
    }
    if (!Number.isInteger(lead) || lead < 0) {
      return 'Lead time must be a whole number of hours (0 or more).';
    }
    const badMenuItem = form.items.find(
      (item) => item.name.trim().length > 120 || (item.description?.length ?? 0) > 500,
    );
    if (badMenuItem) {
      return 'Menu item names must be 120 characters or fewer and descriptions 500 characters or fewer.';
    }
    if (form.items.some((item) => item.imageUrl.trim())) {
      for (const item of form.items) {
        if (!item.imageUrl.trim()) continue;
        try {
          new URL(item.imageUrl.trim());
        } catch {
          return 'Menu item image URLs must be valid URLs.';
        }
      }
    }
    return null;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    const validationMessage = validateForm();
    if (validationMessage) {
      setValidationError(validationMessage);
      toast.error(validationMessage);
      return;
    }

    setValidationError(null);
    setSaving(true);
    try {
      const input: ManagedPackageInput = {
        categoryId: form.categoryId,
        name: form.name.trim(),
        summary: form.summary.trim(),
        description: form.description.trim(),
        images: form.image.trim()
          ? [{ url: form.image.trim(), alt: form.name.trim(), isPrimary: true }]
          : [],
        basePriceMinor: Math.round(Number(form.price) * 100),
        currency: 'BDT',
        pricing: {
          type: 'PER_PERSON',
          minGuests: Number(form.min),
          maxGuests: Number(form.max),
        },
        capacity: {
          minGuests: Number(form.min),
          maxGuests: Number(form.max),
        },
        menus: [
          {
            title: 'Included Menu',
            items: form.items
              .filter((item) => item.name.trim())
              .map((item) => ({
                name: item.name.trim(),
                description: item.description.trim(),
                imageUrl: item.imageUrl.trim() || null,
                foodCategory: item.foodCategory,
              })),
          },
        ],
        inclusions: form.inclusions
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        exclusions: [],
        leadTimeHours: Number(form.lead) || 0,
        serviceAreas: form.serviceAreas
          .split(',')
          .map((area) => area.trim())
          .filter(Boolean),
        tags: [],
      };

      if (packageId) await updateManagedPackage(packageId, input);
      else await createManagedPackage(input);

      toast.success(packageId ? 'Package updated.' : 'Package submitted for approval.');
      router.push('/dashboard/manager/packages');
      router.refresh();
    } catch (error) {
      const message = getManagerApiErrorMessage(error, 'saving this package');
      setValidationError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  if (packageLoading) {
    return (
      <p className="flex items-center gap-2 p-8 text-sm text-[#766762]" role="status">
        <LoaderCircle className="size-4 animate-spin text-[#854653]" aria-hidden="true" />
        Loading package…
      </p>
    );
  }

  const textFields: Array<{
    label: string;
    key: keyof PackageFormState;
    required: boolean;
    type: 'text' | 'integer' | 'decimal';
  }> = [
    { label: 'Package name', key: 'name', required: true, type: 'text' },
    { label: 'Short summary', key: 'summary', required: true, type: 'text' },
    { label: 'Per person price (BDT)', key: 'price', required: true, type: 'decimal' },
    { label: 'Minimum guests', key: 'min', required: true, type: 'integer' },
    { label: 'Maximum guests', key: 'max', required: true, type: 'integer' },
    { label: 'Lead time (hours)', key: 'lead', required: false, type: 'integer' },
    { label: 'Cover image URL', key: 'image', required: false, type: 'text' },
    { label: 'Service areas (comma separated)', key: 'serviceAreas', required: false, type: 'text' },
  ];

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="space-y-5 rounded-3xl border border-[#E8D8C6] bg-white p-5 shadow-sm sm:p-7"
    >
      <div>
        <h1 className="text-2xl font-semibold text-[#493B38]">
          {packageId ? 'Edit package' : 'Add catering package'}
        </h1>
        <p className="mt-1 text-sm text-[#766762]">
          Packages are submitted for platform approval after saving.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {textFields.map(({ label, key, required, type }) => (
          <label key={key} className={labelClass}>
            {label}
            <input
              className={field}
              value={String(form[key])}
              onChange={(event) => set(key, event.target.value)}
              required={required}
              type={type === 'text' ? 'text' : 'number'}
              min={type === 'integer' ? (key === 'min' || key === 'max' ? 1 : 0) : type === 'decimal' ? 0 : undefined}
              step={type === 'integer' ? 1 : type === 'decimal' ? '0.01' : undefined}
            />
          </label>
        ))}

        {renderCategoryField()}
      </div>

      <label className={`block ${labelClass}`}>
        Description
        <textarea
          className={field}
          rows={4}
          value={form.description}
          onChange={(event) => set('description', event.target.value)}
          required
        />
      </label>

      <label className={`block ${labelClass}`}>
        Inclusions (one per line)
        <textarea
          className={field}
          rows={3}
          value={form.inclusions}
          onChange={(event) => set('inclusions', event.target.value)}
        />
      </label>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-[#493B38]">Menu items</h2>
          <button
            type="button"
            onClick={() => setForm((previous) => ({ ...previous, items: [...previous.items, emptyItem()] }))}
            className="text-sm font-semibold text-[#854653]"
          >
            + Add item
          </button>
        </div>

        {form.items.map((item, index) => (
          <div
            key={index}
            className="grid gap-2 rounded-xl bg-[#FAF7F3] p-3 sm:grid-cols-4"
          >
            <input
              aria-label="Item name"
              className={field}
              placeholder="Name"
              value={item.name}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  items: previous.items.map((current, itemIndex) =>
                    itemIndex === index ? { ...current, name: event.target.value } : current,
                  ),
                }))
              }
            />
            <input
              aria-label="Item description"
              className={field}
              placeholder="Description"
              value={item.description}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  items: previous.items.map((current, itemIndex) =>
                    itemIndex === index ? { ...current, description: event.target.value } : current,
                  ),
                }))
              }
            />
            <input
              aria-label="Item image URL"
              className={field}
              placeholder="Image URL"
              value={item.imageUrl}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  items: previous.items.map((current, itemIndex) =>
                    itemIndex === index ? { ...current, imageUrl: event.target.value } : current,
                  ),
                }))
              }
            />
            <div className="flex gap-2">
              <select
                aria-label="Food category"
                className={field}
                value={item.foodCategory}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    items: previous.items.map((current, itemIndex) =>
                      itemIndex === index
                        ? { ...current, foodCategory: event.target.value }
                        : current,
                    ),
                  }))
                }
              >
                {['Main Course', 'Appetizer', 'Dessert', 'Beverage'].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Remove menu item"
                onClick={() =>
                  setForm((previous) => ({
                    ...previous,
                    items: previous.items.filter((_, itemIndex) => itemIndex !== index),
                  }))
                }
                className="rounded-lg px-2 text-[#854653]"
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </section>

      {validationError ? (
        <div
          role="alert"
          className="rounded-xl border border-[#D9A8A8] bg-[#FDF2F2] p-3 text-sm text-[#854653]"
        >
          <p className="font-semibold">Please fix the following before saving:</p>
          <p className="mt-1">{validationError}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          disabled={saving}
          className="rounded-xl bg-[#854653] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save package'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-xl border border-[#E8D8C6] px-5 py-2.5 text-sm"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
