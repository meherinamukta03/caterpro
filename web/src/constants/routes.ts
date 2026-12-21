export const PUBLIC_ROUTES = {
  HOME: '/',
  ABOUT: '/about',
  PACKAGES: '/packages',
  CONTACT: '/contact',
} as const;

export const API_ROUTES = {
  PACKAGES: '/packages',
  FEATURED_PACKAGES: '/packages/featured',
  CATEGORIES: '/categories',
  CONTACT: '/contact',
} as const;

// Booking flow. `NEW` renders the booking details page where a customer
// reviews a package and enters their event information.
export const BOOKING_ROUTES = {
  NEW: '/bookings/new',
} as const;

export const AUTH_ROUTES = {
  LOGIN: '/login',
  REGISTER: '/register',
  AUTH_HANDLER: '/api/auth/[...all]',
} as const;

export const CUSTOMER_ROUTES = {
  HOME: '/dashboard/customer',
  PACKAGES: '/dashboard/customer/packages',
  BOOKINGS: '/dashboard/customer/bookings',
  PAYMENTS: '/dashboard/customer/payments',
  PROFILE: '/dashboard/customer/profile',
} as const;

export const MANAGER_ROUTES = {
  HOME: '/dashboard/manager',
  PACKAGES: '/dashboard/manager/packages',
  PACKAGE_ADD: '/dashboard/manager/packages/add',
  BOOKINGS: '/dashboard/manager/bookings',
  EVENTS: '/dashboard/manager/events',
  PAYMENTS: '/dashboard/manager/payments',
  PROFILE: '/dashboard/manager/profile',
} as const;

export const ADMIN_ROUTES = {
  HOME: '/dashboard/admin',
  CUSTOMERS: '/dashboard/admin/customers',
  MANAGERS: '/dashboard/admin/managers',
  PACKAGES: '/dashboard/admin/packages',
  CATEGORIES: '/dashboard/admin/categories',
  BOOKINGS: '/dashboard/admin/bookings',
  TRANSACTIONS: '/dashboard/admin/transactions',
  ANALYTICS: '/dashboard/admin/analytics',
  PROFILE: '/dashboard/admin/profile',
} as const;
