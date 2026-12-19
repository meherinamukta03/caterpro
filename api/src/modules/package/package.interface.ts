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
  availability: {
    isActive: boolean;
    unavailableDates: string[];
    weeklyBlackout: number[];
  };
}
