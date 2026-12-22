import { HERO_IMAGE_URL } from '@/constants/images';
import { apiClient } from '@/lib/axios';
import type { ApiSuccessEnvelope } from '@/types/domain';

import type { PackageDetailData } from './package-detail.types';

/**
 * Temporary realistic sample payload for the package details page.
 *
 * The shape mirrors what `GET /api/packages/:id` will return once the detail
 * endpoint is wired to MongoDB, so swapping this for a real API call only
 * requires changing `getPackageDetail` below.
 *
 * Image policy: only the verified ImgBB Direct Image URL is used. Menu and
 * business images are `null` on purpose — they render the built-in placeholder
 * until real ImgBB URLs are supplied (no URLs are invented).
 */
export const SAMPLE_PACKAGE_DETAIL: PackageDetailData = {
  id: '507f1f77bcf86cd799439001',
  name: 'Royal Wedding Feast',
  slug: 'royal-wedding-feast',
  summary:
    'A lavish multi-course wedding spread with live counters, premium proteins, and elegant presentation for grand celebrations.',
  description:
    'The Royal Wedding Feast is our signature celebration package, designed for couples who want a grand, full-service dining experience. It pairs a generous buffet of crowd-pleasing classics with live food counters and a dedicated service team, so every course arrives fresh, hot, and beautifully presented from the first welcome drink to the final dessert.',
  categoryName: 'Wedding Catering',
  pricePerPerson: 1250,
  currency: 'BDT',
  minGuests: 50,
  maxGuests: 500,
  isFeatured: true,
  images: [
    {
      url: HERO_IMAGE_URL,
      alt: 'Elegant wedding catering presentation on a warmly styled banquet table',
    },
  ],
  menuItems: [
    {
      id: 'menu-01',
      name: 'Slow-Roasted Beef Brisket',
      description: 'Tender beef brisket slow-roasted for eight hours and finished with a rich pan jus.',
      foodCategory: 'Main Course',
      imageUrl: null,
      imageAlt: null,
    },
    {
      id: 'menu-02',
      name: 'Chicken Korma',
      description: 'Bone-in chicken simmered in a fragrant, creamy yogurt and cashew gravy.',
      foodCategory: 'Main Course',
      imageUrl: null,
      imageAlt: null,
    },
    {
      id: 'menu-03',
      name: 'Vegetable Biryani',
      description: 'Long-grain basmati rice layered with seasonal vegetables and warm spices.',
      foodCategory: 'Main Course',
      imageUrl: null,
      imageAlt: null,
    },
    {
      id: 'menu-04',
      name: 'Chicken Shami Kebab',
      description: 'Silky lentil and minced chicken patties, pan-seared and served with mint chutney.',
      foodCategory: 'Appetizer',
      imageUrl: null,
      imageAlt: null,
    },
    {
      id: 'menu-05',
      name: 'Vegetable Spring Rolls',
      description: 'Crisp golden rolls filled with shredded vegetables and glass noodles.',
      foodCategory: 'Appetizer',
      imageUrl: null,
      imageAlt: null,
    },
    {
      id: 'menu-06',
      name: 'Garden Fresh Salad',
      description: 'Crunchy greens, cucumber, and tomato tossed with a light citrus vinaigrette.',
      foodCategory: 'Salad',
      imageUrl: null,
      imageAlt: null,
    },
    {
      id: 'menu-07',
      name: 'Rasmalai',
      description: 'Soft milk dumplings soaked in cardamom-scented sweetened milk.',
      foodCategory: 'Dessert',
      imageUrl: null,
      imageAlt: null,
    },
    {
      id: 'menu-08',
      name: 'Chocolate Mousse',
      description: 'Airy dark chocolate mousse finished with a dusting of cocoa nibs.',
      foodCategory: 'Dessert',
      imageUrl: null,
      imageAlt: null,
    },
    {
      id: 'menu-09',
      name: 'Masala Chai',
      description: 'Freshly brewed black tea simmered with milk and whole spices.',
      foodCategory: 'Beverage',
      imageUrl: null,
      imageAlt: null,
    },
    {
      id: 'menu-10',
      name: 'Fresh Lime Soda',
      description: 'Chilled lime and mint topped with soda and a hint of rock salt.',
      foodCategory: 'Beverage',
      imageUrl: null,
      imageAlt: null,
    },
  ],
  business: {
    id: 'business-01',
    businessName: 'Feastify Signature Catering',
    managerName: 'Tanvir Rahman',
    imageUrl: null,
    imageAlt: null,
    phone: '+880 1712-345678',
    email: 'events@feastify.example',
    address: 'House 42, Gulshan Avenue, Dhaka 1212, Bangladesh',
  },
  additionalInfo: {
    leadTime: '48 hours notice',
    serviceDuration: '6 hours of service',
    serviceAreas: ['Dhaka', 'Gazipur', 'Narayanganj'],
    inclusions: [
      'Professional service staff',
      'Live food counters',
      'Tableware and serving equipment',
      'Setup and cleanup',
    ],
    exclusions: ['Beverage bar packages', 'Venue decoration', 'Tiered wedding cake'],
    tags: ['Wedding', 'Buffet', 'Premium', 'Live counter'],
  },
};

/**
 * Loads a package detail record.
 *
 * Replace the static return with an API call once the backend exposes
 * `GET /api/packages/:id`, for example:
 *
 *   const response = await apiClient.get<ApiSuccessEnvelope<PackageDetailData>>(
 *     `${API_ROUTES.PACKAGES}/${id}`,
 *   );
 *   return response.data.data;
 */
export async function getPackageDetail(id: string): Promise<PackageDetailData> {
  const response = await apiClient.get<ApiSuccessEnvelope<PackageDetailData>>(`/packages/${encodeURIComponent(id)}`);
  return response.data.data;
}
