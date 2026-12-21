import { Router } from 'express';

import { contactController } from './contact.controller.js';

export const contactRoutes = Router();

contactRoutes.post('/', contactController.submit);
