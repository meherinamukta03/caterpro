import type { RequestHandler } from 'express';

import { sendError } from '../utils/response.js';

export const notFound: RequestHandler = (req, res) => {
  sendError(res, 'Resource not found', {
    status: 404,
    code: 'NOT_FOUND',
    requestId: req.requestId,
  });
};
