import type { RequestHandler } from 'express';

import { sendSuccess } from '../../utils/response.js';

const chat: RequestHandler = (_req, res) => {
  return sendSuccess(res, {
    assistant: 'CaterPro Assistant',
    status: 'placeholder',
    message: 'The assistant is not available yet. Please try again after it has been enabled.',
  }, { message: 'AI chat endpoint is ready' });
};

export const aiController = { chat } satisfies { chat: RequestHandler };
