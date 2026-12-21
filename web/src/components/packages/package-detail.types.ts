export type FoodCategory =
  | 'Main Course'
  | 'Appetizer'
  | 'Salad'
  | 'Dessert'
  | 'Beverage';

export interface PackageGalleryImage {
  url: string | null;
  alt: string | null;
}

export interface PackageMenuItem {
  id: string;
  name: string;
  description: string;
  foodCategory: FoodCategory;
  imageUrl: string | null;
  imageAlt: string | null;
}

export interface CateringBusiness {
  id: string;
  businessName: string;
  managerName: string;
  imageUrl: string | null;
  imageAlt: string | null;
  phone: string;
  email: string;
  address: string;
}

export interface PackageAdditionalInfo {
  leadTime: string;
  serviceDuration: string;
  serviceAreas: string[];
  inclusions: string[];
  exclusions: string[];
  tags: string[];
}

export interface PackageDetailData {
  id: string;
  name: string;
  slug: string;
  summary: string;
  description: string;
  categoryName: string;
  pricePerPerson: number;
  currency: string;
  minGuests: number;
  maxGuests: number;
  isFeatured: boolean;
  images: PackageGalleryImage[];
  menuItems: PackageMenuItem[];
  business: CateringBusiness;
  additionalInfo: PackageAdditionalInfo;
}
