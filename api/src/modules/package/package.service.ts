import { Types } from 'mongoose';

import { connectDatabase, getDatabase } from '../../config/db.js';
import { getAuth } from '../../config/auth.js';
import { AppError } from '../../utils/app-error.js';
import type { PaginationMeta } from '../../types/index.js';
import { CategoryModel } from '../category/category.model.js';

import type {
  FeaturedPackage,
  PackageListQuery,
  PackageListResult,
  PackageService,
  PackageSort,
} from './package.interface.js';
import type { CreatePackageInput, UpdatePackageInput } from './package.validation.js';
import { PackageModel } from './package.model.js';

const FEATURED_LIMIT = 4;

interface PackageDoc {
  _id: unknown;
  name: string;
  slug: string;
  summary: string;
  description?: string | null;
  basePriceMinor: number;
  currency: string;
  categoryId: unknown;
  capacity: { minGuests: number; maxGuests: number };
  pricing?: { maxGuests?: number | null };
  images?: Array<{ url: string; alt?: string | null; isPrimary?: boolean }>;
  isFeatured?: boolean;
  createdAt?: Date | string;
}

interface CategoryNameDoc {
  _id: unknown;
  name: string;
}

function idToString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toString' in value) {
    return String(value);
  }
  return '';
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toFeaturedPackage(
  doc: PackageDoc,
  categoryNames: Map<string, string>,
): FeaturedPackage {
  const image = doc.images?.find((item) => item.isPrimary) ?? doc.images?.[0];

  return {
    id: idToString(doc._id),
    name: doc.name,
    slug: doc.slug,
    summary: doc.summary,
    pricePerPerson: doc.basePriceMinor / 100,
    currency: doc.currency,
    minGuests: doc.capacity.minGuests,
    maxGuests: doc.capacity.maxGuests,
    categoryName: categoryNames.get(idToString(doc.categoryId)) ?? 'Catering',
    imageUrl: image?.url ?? null,
    imageAlt: image?.alt ?? null,
    isFeatured: doc.isFeatured ?? false,
  };
}

async function getCategoryNames(categoryIds: unknown[]): Promise<Map<string, string>> {
  const uniqueIds = categoryIds.filter(
    (value, index, values) =>
      values.findIndex((item) => idToString(item) === idToString(value)) === index,
  );

  if (uniqueIds.length === 0) return new Map();

  const categories = (await CategoryModel.find({
    _id: { $in: uniqueIds },
    isActive: true,
    deletedAt: null,
  })
    .select('name')
    .lean()) as unknown as CategoryNameDoc[];

  return new Map(categories.map((category) => [idToString(category._id), category.name]));
}

function getSort(sort: PackageSort): Record<string, 1 | -1> {
  switch (sort) {
    case 'price_asc':
      return { basePriceMinor: 1, createdAt: -1 };
    case 'price_desc':
      return { basePriceMinor: -1, createdAt: -1 };
    case 'name_asc':
      return { name: 1 };
    default:
      return { createdAt: -1, _id: -1 };
  }
}

/** Only packages owned by an active, authorized MANAGER may be shown publicly. */
async function getActiveManagerIds(): Promise<string[]> {
  const users = await getDatabase()
    .collection('user')
    .find({ role: 'MANAGER', isActive: { $ne: false } })
    .project({ _id: 1 })
    .toArray();
  return users.map((user) => String(user._id));
}

async function getFeatured(): Promise<FeaturedPackage[]> {
  await connectDatabase();

  const managerIds = await getActiveManagerIds();
  if (managerIds.length === 0) return [];

  const eligible: Record<string, unknown> = {
    approvalStatus: 'APPROVED',
    'availability.isActive': true,
    deletedAt: null,
    createdBy: { $in: managerIds },
  };

  const select = 'name slug summary basePriceMinor currency categoryId capacity.minGuests capacity.maxGuests images.url images.alt images.isPrimary isFeatured';
  const sort = { featuredRank: -1, createdAt: -1 } as const;

  // Use explicitly featured packages when available; otherwise fall back to
  // approved, visible packages from active managers so approved offers are not
  // silently hidden from the homepage.
  const featured = (await PackageModel.find({ ...eligible, isFeatured: true })
    .select(select)
    .sort(sort)
    .limit(FEATURED_LIMIT)
    .lean()) as unknown as PackageDoc[];

  const packages = featured.length > 0
    ? featured
    : (await PackageModel.find(eligible).select(select).sort(sort).limit(FEATURED_LIMIT).lean()) as unknown as PackageDoc[];

  if (packages.length === 0) return [];

  const categoryNames = await getCategoryNames(packages.map((item) => item.categoryId));
  return packages.map((item) => toFeaturedPackage(item, categoryNames));
}

async function list(query: PackageListQuery): Promise<PackageListResult> {
  await connectDatabase();

  const managerIds = await getActiveManagerIds();
  const conditions: Record<string, unknown>[] = [
    { approvalStatus: 'APPROVED' },
    { 'availability.isActive': true },
    { deletedAt: null },
    { createdBy: { $in: managerIds } },
  ];

  if (query.featured) conditions.push({ isFeatured: true });

  if (query.minPrice !== undefined) {
    conditions.push({ basePriceMinor: { $gte: Math.round(query.minPrice * 100) } });
  }

  if (query.maxPrice !== undefined) {
    conditions.push({ basePriceMinor: { $lte: Math.round(query.maxPrice * 100) } });
  }

  if (query.guestCount !== undefined) {
    conditions.push({ 'capacity.minGuests': { $lte: query.guestCount } });
    conditions.push({ 'capacity.maxGuests': { $gte: query.guestCount } });
    conditions.push({
      $or: [
        { 'pricing.minGuests': { $exists: false } },
        { 'pricing.minGuests': null },
        { 'pricing.minGuests': { $lte: query.guestCount } },
      ],
    });
    conditions.push({
      $or: [
        { 'pricing.maxGuests': { $exists: false } },
        { 'pricing.maxGuests': null },
        { 'pricing.maxGuests': { $gte: query.guestCount } },
      ],
    });
  }

  if (query.category) {
    let categoryIds: unknown[] = [];

    if (Types.ObjectId.isValid(query.category)) {
      categoryIds = [new Types.ObjectId(query.category)];
    } else {
      const normalizedSlug = query.category.toLowerCase();
      const exactNamePattern = new RegExp(`^${escapeRegex(query.category)}$`, 'i');
      const categories = (await CategoryModel.find({
        $or: [{ slug: normalizedSlug }, { name: exactNamePattern }],
        isActive: true,
        deletedAt: null,
      })
        .select('_id')
        .lean()) as unknown as Array<{ _id: unknown }>;
      categoryIds = categories.map((category) => category._id);
    }

    conditions.push({ categoryId: { $in: categoryIds } });
  }

  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), 'i');
    const matchingCategories = (await CategoryModel.find({
      name: pattern,
      isActive: true,
      deletedAt: null,
    })
      .select('_id')
      .lean()) as unknown as Array<{ _id: unknown }>;

    const searchConditions: Record<string, unknown>[] = [
      { name: pattern },
      { summary: pattern },
      { description: pattern },
      { 'menus.items.name': pattern },
    ];

    if (matchingCategories.length > 0) {
      searchConditions.push({
        categoryId: { $in: matchingCategories.map((category) => category._id) },
      });
    }

    conditions.push({ $or: searchConditions });
  }

  const filter = { $and: conditions };

  const sort = getSort(query.sort);
  const skip = (query.page - 1) * query.limit;
  const listingQuery = PackageModel.find(filter)
    .select(
      'name slug summary description basePriceMinor currency categoryId capacity.minGuests capacity.maxGuests images.url images.alt images.isPrimary isFeatured createdAt',
    )
    .sort(sort)
    .skip(skip)
    .limit(query.limit);

  if (query.sort === 'name_asc') {
    listingQuery.collation({ locale: 'en', strength: 2 });
  }

  const [docs, total] = await Promise.all([
    listingQuery.lean(),
    PackageModel.countDocuments(filter),
  ]);

  const packages = docs as unknown as PackageDoc[];

  const categoryNames = await getCategoryNames(packages.map((item) => item.categoryId));
  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  const pagination: PaginationMeta = {
    page: query.page,
    limit: query.limit,
    total,
    totalPages,
    hasNext: query.page < totalPages,
    hasPrev: query.page > 1,
  };

  return {
    items: packages.map((item) => toFeaturedPackage(item, categoryNames)),
    pagination,
  };
}

async function getPublicById(id: string) {
  await connectDatabase();
  if (!Types.ObjectId.isValid(id)) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  const managerIds = await getActiveManagerIds();
  const pkg = await PackageModel.findOne({ _id: id, approvalStatus: 'APPROVED', 'availability.isActive': true, deletedAt: null, createdBy: { $in: managerIds } }).lean() as unknown as (PackageDoc & {
    description?: string | null; pricing?: PackageDoc['pricing'] & { type?: string; extraGuestPriceMinor?: number | null };
    menus?: Array<{ _id?: unknown; title: string; items: Array<{ _id?: unknown; name: string; description?: string | null; imageUrl?: string | null; foodCategory?: string }> }>;
    inclusions?: string[]; exclusions?: string[]; tags?: string[]; leadTimeHours?: number; durationHours?: number | null; serviceAreas?: string[]; createdBy?: unknown;
  }) | null;
  if (!pkg) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  const categoryNames = await getCategoryNames([pkg.categoryId]);
  const managerId = idToString(pkg.createdBy);
  let manager: Record<string, unknown> | null = null;
  if (managerId) {
    const ctx = await getAuth().$context;
    manager = await ctx.adapter.findOne<Record<string, unknown>>({ model: 'user', where: [{ field: 'id', value: managerId }] });
  }
  const categoryName = categoryNames.get(idToString(pkg.categoryId)) ?? 'Catering';
  const menuItems = (pkg.menus ?? []).flatMap((menu, menuIndex) => menu.items.map((item, itemIndex) => ({
    id: idToString(item._id) || `${menuIndex}-${itemIndex}`,
    name: item.name,
    description: item.description ?? '',
    foodCategory: item.foodCategory ?? menu.title,
    imageUrl: item.imageUrl ?? null,
    imageAlt: item.name,
  })));
  const image = pkg.images?.find((item) => item.isPrimary) ?? pkg.images?.[0];
  const minGuests = pkg.capacity?.minGuests ?? 1;
  const maxGuests = pkg.capacity?.maxGuests ?? minGuests;
  return {
    id: idToString(pkg._id), name: pkg.name, slug: pkg.slug, summary: pkg.summary,
    description: pkg.description ?? pkg.summary, categoryName,
    pricePerPerson: pkg.basePriceMinor / 100, currency: pkg.currency,
    minGuests, maxGuests, isFeatured: pkg.isFeatured ?? false,
    images: (pkg.images ?? []).map((item) => ({ url: item.url, alt: item.alt ?? null })),
    menuItems,
    business: {
      id: managerId,
      businessName: typeof manager?.businessName === 'string' ? manager.businessName : categoryName,
      managerName: typeof manager?.name === 'string' ? manager.name : 'Catering Manager',
      imageUrl: typeof manager?.businessImage === 'string' ? manager.businessImage : null,
      imageAlt: null,
      phone: typeof manager?.businessPhone === 'string' ? manager.businessPhone : '',
      email: typeof manager?.email === 'string' ? manager.email : '',
      address: typeof manager?.businessAddress === 'string' ? manager.businessAddress : '',
    },
    additionalInfo: {
      leadTime: `${pkg.leadTimeHours ?? 0} hours`,
      serviceDuration: pkg.durationHours ? `${pkg.durationHours} hours` : 'To be confirmed',
      serviceAreas: pkg.serviceAreas ?? [], inclusions: pkg.inclusions ?? [], exclusions: pkg.exclusions ?? [], tags: pkg.tags ?? [],
    },
    priceType: pkg.pricing?.type ?? 'PER_PERSON',
    extraGuestPriceMinor: pkg.pricing?.extraGuestPriceMinor ?? null,
    primaryImage: image?.url ?? null,
  };
}

function serializeManagedPackage(pkg: Record<string, any>, categoryName: string) {
  return {
    id: idToString(pkg._id),
    categoryId: idToString(pkg.categoryId),
    categoryName,
    name: pkg.name,
    slug: pkg.slug,
    summary: pkg.summary,
    description: pkg.description ?? '',
    basePriceMinor: pkg.basePriceMinor,
    currency: pkg.currency,
    pricing: pkg.pricing,
    menus: (pkg.menus ?? []).map((menu: Record<string, any>) => ({
      id: idToString(menu._id),
      title: menu.title,
      items: (menu.items ?? []).map((item: Record<string, any>) => ({
        id: idToString(item._id),
        name: item.name,
        description: item.description ?? '',
        imageUrl: item.imageUrl ?? '',
        foodCategory: item.foodCategory ?? 'Main Course',
      })),
    })),
    inclusions: pkg.inclusions ?? [],
    exclusions: pkg.exclusions ?? [],
    images: pkg.images ?? [],
    capacity: pkg.capacity,
    leadTimeHours: pkg.leadTimeHours,
    durationHours: pkg.durationHours ?? null,
    serviceAreas: pkg.serviceAreas ?? [],
    availability: pkg.availability,
    approvalStatus: pkg.approvalStatus,
    isFeatured: pkg.isFeatured ?? false,
    createdAt: pkg.createdAt,
    updatedAt: pkg.updatedAt,
  };
}

async function getManagedPackage(id: string, managerId: string) {
  await connectDatabase();
  if (!Types.ObjectId.isValid(id)) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  const pkg = await PackageModel.findOne({ _id: id, createdBy: managerId, deletedAt: null }).lean() as unknown as Record<string, any> | null;
  if (!pkg) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  const names = await getCategoryNames([pkg.categoryId]);
  return serializeManagedPackage(pkg, names.get(idToString(pkg.categoryId)) ?? 'Catering');
}

async function listManagedPackages(managerId: string) {
  await connectDatabase();
  const docs = await PackageModel.find({ createdBy: managerId, deletedAt: null }).sort({ createdAt: -1 }).lean() as unknown as Array<Record<string, any>>;
  const names = await getCategoryNames(docs.map((item) => item.categoryId));
  return docs.map((doc) => serializeManagedPackage(doc, names.get(idToString(doc.categoryId)) ?? 'Catering'));
}

function packageSlug(name: string) {
  const base = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'catering-package';
  return `${base}-${Date.now().toString(36)}`;
}

async function validateCategory(categoryId: string) {
  if (!Types.ObjectId.isValid(categoryId)) throw new AppError('Choose a valid catering category.', 400, 'INVALID_CATEGORY');
  const category = await CategoryModel.findOne({ _id: categoryId, isActive: true, deletedAt: null }).select('_id').lean();
  if (!category) throw new AppError('That catering category is unavailable.', 400, 'INVALID_CATEGORY');
}

async function createManagedPackage(input: CreatePackageInput, managerId: string) {
  await connectDatabase();
  await validateCategory(input.categoryId);
  const maxGuests = input.capacity.maxGuests;
  if (input.capacity.minGuests > maxGuests) throw new AppError('Minimum guests cannot exceed maximum guests.', 400, 'INVALID_CAPACITY');
  const created = await PackageModel.create({
    ...input,
    slug: packageSlug(input.name),
    createdBy: managerId,
    approvalStatus: 'PENDING',
    isFeatured: false,
    featuredRank: 0,
    availability: { isActive: true, unavailableDates: [], weeklyBlackout: [] },
  });
  return getManagedPackage(String(created._id), managerId);
}

async function updateManagedPackage(id: string, input: UpdatePackageInput, managerId: string) {
  await connectDatabase();
  if (!Types.ObjectId.isValid(id)) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  if (input.categoryId) await validateCategory(input.categoryId);
  if (input.capacity && input.capacity.minGuests > input.capacity.maxGuests) {
    throw new AppError('Minimum guests cannot exceed maximum guests.', 400, 'INVALID_CAPACITY');
  }
  const exists = await PackageModel.findOne({ _id: id, createdBy: managerId, deletedAt: null }).select('_id').lean();
  if (!exists) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  const result = await PackageModel.updateOne(
    { _id: id, createdBy: managerId, deletedAt: null },
    { $set: { ...input, approvalStatus: 'PENDING' } },
  );
  if (result.matchedCount !== 1) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  return getManagedPackage(id, managerId);
}

async function deleteManagedPackage(id: string, managerId: string) {
  await connectDatabase();
  if (!Types.ObjectId.isValid(id)) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  const result = await PackageModel.updateOne(
    { _id: id, createdBy: managerId, deletedAt: null },
    { $set: { deletedAt: new Date(), 'availability.isActive': false } },
  );
  if (result.modifiedCount !== 1) throw new AppError('Package not found.', 404, 'PACKAGE_NOT_FOUND');
  return { id, deleted: true };
}

export const packageService = {
  getFeatured,
  list,
  getPublicById,
  getManagedPackage,
  listManagedPackages,
  createManagedPackage,
  updateManagedPackage,
  deleteManagedPackage,
} satisfies Pick<PackageService, 'getFeatured' | 'list'> & {
  getPublicById: (id: string) => Promise<unknown>;
  getManagedPackage: (id: string, managerId: string) => Promise<unknown>;
  listManagedPackages: (managerId: string) => Promise<unknown[]>;
  createManagedPackage: (input: CreatePackageInput, managerId: string) => Promise<unknown>;
  updateManagedPackage: (id: string, input: UpdatePackageInput, managerId: string) => Promise<unknown>;
  deleteManagedPackage: (id: string, managerId: string) => Promise<{ id: string; deleted: boolean }>;
};
