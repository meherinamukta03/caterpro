import { isAxiosError } from 'axios';

import { API_ROUTES } from '@/constants/routes';
import { apiClient } from '@/lib/axios';
import type {
  ApiSuccessEnvelope,
  PackageListQueryParams,
  PackageSummary,
  PaginationMeta,
  PublicCategory,
} from '@/types/domain';

export interface PackageListResponse {
  items: PackageSummary[];
  meta: PaginationMeta;
}

const DEFAULT_META: PaginationMeta = {
  page: 1,
  limit: 9,
  total: 0,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
};

export function getPackageApiErrorMessage(error: unknown, subject = 'packages'): string {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    if (status === 400) {
      return `Some filter values look invalid. Please review your selections and try again.`;
    }
    if (status === 503) {
      return `Package data is temporarily unavailable. Please try again shortly.`;
    }
    if (!error.response) {
      return `Unable to reach the package service. Check your connection and try again.`;
    }
  }

  return `We could not load ${subject} right now. Please try again.`;
}

function buildPackageQuery(params: PackageListQueryParams): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {};

  if (params.search?.trim()) query.search = params.search.trim();
  if (params.category?.trim()) query.category = params.category.trim();
  if (params.minPrice !== undefined) query.minPrice = params.minPrice;
  if (params.maxPrice !== undefined) query.maxPrice = params.maxPrice;
  if (params.guestCount !== undefined) query.guestCount = params.guestCount;
  if (params.featured) query.featured = true;
  if (params.sort) query.sort = params.sort;
  if (params.page !== undefined) query.page = params.page;
  if (params.limit !== undefined) query.limit = params.limit;

  return query;
}

export async function getPackages(
  params: PackageListQueryParams,
  signal?: AbortSignal,
): Promise<PackageListResponse> {
  const response = await apiClient.get<ApiSuccessEnvelope<PackageSummary[]>>(API_ROUTES.PACKAGES, {
    params: buildPackageQuery(params),
    signal,
  });

  const items = Array.isArray(response.data.data) ? response.data.data : [];
  const meta = response.data.meta ?? {
    ...DEFAULT_META,
    page: params.page ?? 1,
    limit: params.limit ?? 9,
    total: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / (params.limit ?? 9))),
  };

  return { items, meta };
}

export async function getFeaturedPackages(signal?: AbortSignal): Promise<PackageSummary[]> {
  const response = await apiClient.get<ApiSuccessEnvelope<PackageSummary[]>>(
    API_ROUTES.FEATURED_PACKAGES,
    { signal },
  );

  return Array.isArray(response.data.data) ? response.data.data : [];
}

export function getCategoryApiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    if (!error.response) {
      return 'Unable to reach the category service. Check your connection and try again.';
    }
    if (error.response.status === 503) {
      return 'Categories are temporarily unavailable. Please try again shortly.';
    }

    const serverMessage = (
      error.response.data as { error?: { message?: string } } | undefined
    )?.error?.message;
    if (serverMessage) return serverMessage;
  }

  return 'We could not load catering categories right now. Please try again.';
}

export async function getPublicCategories(signal?: AbortSignal): Promise<PublicCategory[]> {
  const response = await apiClient.get<ApiSuccessEnvelope<PublicCategory[]>>(
    API_ROUTES.CATEGORIES,
    { signal },
  );

  return Array.isArray(response.data.data) ? response.data.data : [];
}
