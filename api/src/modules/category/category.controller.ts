import type { RequestHandler } from 'express';

import { sendError, sendSuccess } from '../../utils/response.js';

import { categoryService } from './category.service.js';

const listPublic: RequestHandler = async (_req, res) => {
  try {
    const categories = await categoryService.listPublic();

    sendSuccess(res, categories, {
      message: 'Categories retrieved',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Categories are unavailable right now.';

    sendError(res, message, {
      status: 503,
      code: 'CATEGORIES_UNAVAILABLE',
    });
  }
};

export const categoryController = {
  listPublic,
} satisfies { listPublic: RequestHandler };

export interface CategoryController {
  listPublic: RequestHandler;
}
