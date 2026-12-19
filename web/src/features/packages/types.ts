export interface MenuItem {
  id: string;
  name: string;
  description?: string;
}

export interface PackageMenuInput {
  title: string;
  items: MenuItem[];
}

export interface PackageImage {
  id: string;
  url: string;
  alt?: string;
  isPrimary: boolean;
}

export interface PackageSummary {
  id: string;
  name: string;
  slug: string;
  summary: string;
  basePriceMinor: number;
  currency: string;
  minGuests: number;
  maxGuests: number;
  primaryImageUrl?: string | null;
  tags: string[];
}

export interface PackageFilters {
  q?: string;
  categoryId?: string;
  minPriceMinor?: number;
  maxPriceMinor?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'rating';
  page?: number;
  limit?: number;
}
