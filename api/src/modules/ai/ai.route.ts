import { Router } from 'express';
import { z } from 'zod';

import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { aiController } from './ai.controller.js';

export const aiRoutes = Router();

const chatRequestSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty.').max(4000, 'Message must be 4000 characters or fewer.'),
});

aiRoutes.post('/chat', authenticate, validate(chatRequestSchema), asyncHandler(aiController.chat));
