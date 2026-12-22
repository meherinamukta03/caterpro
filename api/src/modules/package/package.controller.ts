import type { RequestHandler } from 'express';

import { sendError, sendSuccess } from '../../utils/response.js';
import { asyncHandler } from '../../utils/async-handler.js';

import { packageService } from './package.service.js';
import { packageQuerySchema } from './package.validation.js';

const list: RequestHandler = async (req, res) => {
  const parsed = packageQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    sendError(res, 'Invalid package query parameters.', {
      status: 400,
      code: 'INVALID_PACKAGE_QUERY',
      details: parsed.error.flatten(),
    });
    return;
  }

  const { search, category, minPrice, maxPrice, guestCount, featured, sort, page, limit } =
    parsed.data;

  try {
    const result = await packageService.list({
      search,
      category,
      minPrice,
      maxPrice,
      guestCount,
      featured,
      sort,
      page,
      limit,
    });

    sendSuccess(res, result.items, {
      message: 'Packages retrieved',
      meta: result.pagination,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Packages are unavailable right now.';

    sendError(res, message, {
      status: 503,
      code: 'PACKAGES_UNAVAILABLE',
    });
  }
};

const featured: RequestHandler = async (_req, res) => {
  try {
    const packages = await packageService.getFeatured();

    sendSuccess(res, packages, {
      message: 'Featured packages retrieved',
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Featured packages are unavailable right now.';

    sendError(res, message, {
      status: 503,
      code: 'FEATURED_PACKAGES_UNAVAILABLE',
    });
  }
};

const detail: RequestHandler = asyncHandler(async (req, res) => {
  const pkg = await packageService.getPublicById(req.params.id ?? '');
  sendSuccess(res, pkg, { message: 'Package details retrieved' });
});

export const packageController = {
  list,
  featured,
  detail,
} satisfies { list: RequestHandler; featured: RequestHandler; detail: RequestHandler };

export interface PackageController {
  list: RequestHandler;
  featured: RequestHandler;
  detail: RequestHandler;
}
