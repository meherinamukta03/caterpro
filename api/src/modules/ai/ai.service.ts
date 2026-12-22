import { connectDatabase } from '../../config/db.js';
import { CategoryModel } from '../category/category.model.js';
import { PackageModel } from '../package/package.model.js';

interface AssistantPackageDocument {
  _id: { toString(): string };
  categoryId: { toString(): string };
  name: string;
  summary: string;
  description?: string | null;
  basePriceMinor: number;
  currency: string;
  pricing?: { type?: 'FIXED' | 'PER_PERSON'; minGuests?: number | null; maxGuests?: number | null };
  capacity: { minGuests: number; maxGuests: number };
  menus: Array<{ title: string; items: Array<{ name: string; description?: string | null; foodCategory?: string }> }>;
  inclusions: string[];
  exclusions: string[];
  tags: string[];
}

interface CategoryDocument {
  _id: { toString(): string };
  name: string;
}

export interface AssistantPackage {
  id: string;
  name: string;
  categoryName: string;
  summary: string;
  description: string | null;
  basePriceMinor: number;
  currency: string;
  pricingType: 'FIXED' | 'PER_PERSON' | null;
  pricingMinGuests: number | null;
  pricingMaxGuests: number | null;
  capacity: { minGuests: number; maxGuests: number };
  menus: AssistantPackageDocument['menus'];
  inclusions: string[];
  exclusions: string[];
  tags: string[];
}

export async function getAvailableAssistantPackages(): Promise<AssistantPackage[]> {
  await connectDatabase();
  const documents = await PackageModel.find({
    approvalStatus: 'APPROVED',
    'availability.isActive': true,
    deletedAt: null,
  })
    .select('name summary description categoryId basePriceMinor currency pricing.type pricing.minGuests pricing.maxGuests capacity.minGuests capacity.maxGuests menus.title menus.items.name menus.items.description menus.items.foodCategory inclusions exclusions tags')
    .sort({ isFeatured: -1, 'rating.average': -1, createdAt: -1 })
    .limit(100)
    .lean() as unknown as AssistantPackageDocument[];

  if (!documents.length) return [];

  const categories = await CategoryModel.find({
    _id: { $in: documents.map((item) => item.categoryId) },
    isActive: true,
    deletedAt: null,
  })
    .select('name')
    .lean() as unknown as CategoryDocument[];
  const categoryNames = new Map(categories.map((item) => [item._id.toString(), item.name]));

  return documents.flatMap((item) => {
    const categoryName = categoryNames.get(item.categoryId.toString());
    if (!categoryName) return [];

    return [{
      id: item._id.toString(),
      name: item.name,
      categoryName,
      summary: item.summary,
      description: item.description ?? null,
      basePriceMinor: item.basePriceMinor,
      currency: item.currency,
      pricingType: item.pricing?.type ?? null,
      pricingMinGuests: item.pricing?.minGuests ?? null,
      pricingMaxGuests: item.pricing?.maxGuests ?? null,
      capacity: item.capacity,
      menus: (item.menus ?? []).slice(0, 12).map((menu) => ({
        title: menu.title,
        items: (menu.items ?? []).slice(0, 20).map((food) => ({
          name: food.name,
          description: food.description ?? null,
          foodCategory: food.foodCategory ?? 'Main Course',
        })),
      })),
      inclusions: (item.inclusions ?? []).slice(0, 30),
      exclusions: (item.exclusions ?? []).slice(0, 30),
      tags: (item.tags ?? []).slice(0, 30),
    }];
  });
}
