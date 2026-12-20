import type { PaginationMeta } from '../../types/index.js';

export type PackageApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type PackageSort = 'newest' | 'price_asc' | 'price_desc' | 'name_asc';

export interface EmbeddedMenuItem {
  id: string;
  name: string;
  description?: string;
}

export interface PackageImageRecord {
  id: string;
  url: string;
  alt?: string;
  isPrimary: boolean;
}

export interface PackagePricing {
  type: 'FIXED' | 'PER_PERSON';
  minGuests?: number;
  maxGuests?: number;
  extraGuestPriceMinor?: number;
}

export interface PackageRecord {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  summary: string;
  basePriceMinor: number;
  currency: string;
  pricing: PackagePricing;
  capacity: { minGuests: number; maxGuests: number };
  menus: Array<{ title: string; items: EmbeddedMenuItem[] }>;
  images: PackageImageRecord[];
  tags: string[];
  leadTimeHours: number;
  serviceAreas: string[];
  approvalStatus: PackageApprovalStatus;
  isFeatured: boolean;
  featuredRank: number;
  availability: {
    isActive: boolean;
    unavailableDates: string[];
    weeklyBlackout: number[];
  };
}

export interface FeaturedPackage {
  id: string;
  name: string;
  slug: string;
  summary: string;
  pricePerPerson: number;
  currency: string;
  minGuests: number;
  maxGuests: number;
  categoryName: string;
  imageUrl: string | null;
  imageAlt: string | null;
  isFeatured: boolean;
}

export interface PackageListQuery {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  guestCount?: number;
  featured?: boolean;
  sort: PackageSort;
  page: number;
  limit: number;
}

export interface PackageListResult {
  items: FeaturedPackage[];
  pagination: PaginationMeta;
}

export interface PackageService {
  getFeatured(): Promise<FeaturedPackage[]>;
  list(query: PackageListQuery): Promise<PackageListResult>;
  getBySlug(slug: string): Promise<unknown>;
  create(input: unknown, actorId: string): Promise<unknown>;
  update(id: string, input: unknown): Promise<unknown>;
  setAvailability(id: string, isActive: boolean): Promise<unknown>;
}
