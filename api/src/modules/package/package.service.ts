import { Types } from 'mongoose';

import { connectDatabase } from '../../config/db.js';
import type { PaginationMeta } from '../../types/index.js';
import { CategoryModel } from '../category/category.model.js';

import type {
  FeaturedPackage,
  PackageListQuery,
  PackageListResult,
  PackageService,
  PackageSort,
} from './package.interface.js';
import { PackageModel } from './package.model.js';

const FEATURED_LIMIT = 6;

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

async function getFeatured(): Promise<FeaturedPackage[]> {
  await connectDatabase();

  const packages = (await PackageModel.find({
    approvalStatus: 'APPROVED',
    isFeatured: true,
    'availability.isActive': true,
    deletedAt: null,
  })
    .select(
      'name slug summary basePriceMinor currency categoryId capacity.minGuests capacity.maxGuests images.url images.alt images.isPrimary isFeatured',
    )
    .sort({ featuredRank: -1, createdAt: -1 })
    .limit(FEATURED_LIMIT)
    .lean()) as unknown as PackageDoc[];

  if (packages.length === 0) return [];

  const categoryNames = await getCategoryNames(packages.map((item) => item.categoryId));
  return packages.map((item) => toFeaturedPackage(item, categoryNames));
}

async function list(query: PackageListQuery): Promise<PackageListResult> {
  await connectDatabase();

  const conditions: Record<string, unknown>[] = [
    { approvalStatus: 'APPROVED' },
    { 'availability.isActive': true },
    { deletedAt: null },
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

export const packageService = {
  getFeatured,
  list,
} satisfies Pick<PackageService, 'getFeatured' | 'list'>;
