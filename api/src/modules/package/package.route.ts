import { Router } from 'express';

import { packageController } from './package.controller.js';

export const packageRoutes = Router();

packageRoutes.get('/', packageController.list);
packageRoutes.get('/featured', packageController.featured);
packageRoutes.get('/:id', packageController.detail);
