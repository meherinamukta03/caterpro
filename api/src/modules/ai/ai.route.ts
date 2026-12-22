import { Router } from 'express';

import { authenticate } from '../../middleware/authenticate.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { aiController } from './ai.controller.js';

export const aiRoutes = Router();

aiRoutes.post('/chat', authenticate, asyncHandler(aiController.chat));
