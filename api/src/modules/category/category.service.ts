import { connectDatabase } from '../../config/db.js';

import type { CategoryService, PublicCategory } from './category.interface.js';
import { CategoryModel } from './category.model.js';

interface CategoryDoc {
  _id: unknown;
  name: string;
  slug: string;
}

function idToString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toString' in value) {
    return String(value);
  }
  return '';
}

async function listPublic(): Promise<PublicCategory[]> {
  await connectDatabase();

  const categories = (await CategoryModel.find({
    isActive: true,
    deletedAt: null,
  })
    .select('name slug')
    .sort({ sortOrder: 1, name: 1 })
    .lean()) as unknown as CategoryDoc[];

  return categories.map((category) => ({
    id: idToString(category._id),
    name: category.name,
    slug: category.slug,
  }));
}

export const categoryService = {
  listPublic,
} satisfies Pick<CategoryService, 'listPublic'>;
