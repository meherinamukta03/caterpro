import { Router } from 'express';

import { aiRoutes } from '../modules/ai/ai.route.js';
import { adminRoutes } from '../modules/admin/admin.route.js';
import { analyticsRoutes } from '../modules/analytics/analytics.route.js';
import { authRoutes } from '../modules/auth/auth.route.js';
import { bookingRoutes } from '../modules/booking/booking.route.js';
import { categoryRoutes } from '../modules/category/category.route.js';
import { contactRoutes } from '../modules/contact/contact.route.js';
import { managerRoutes } from '../modules/manager/manager.route.js';
import { packageRoutes } from '../modules/package/package.route.js';
import { paymentRoutes } from '../modules/payment/payment.route.js';
import { reviewRoutes } from '../modules/review/review.route.js';
import { userRoutes } from '../modules/user/user.route.js';

export const routes = Router();

routes.use('/auth', authRoutes);
routes.use('/users', userRoutes);
routes.use('/admin', adminRoutes);
routes.use('/manager', managerRoutes);
routes.use('/packages', packageRoutes);
routes.use('/categories', categoryRoutes);
routes.use('/contact', contactRoutes);
routes.use('/bookings', bookingRoutes);
routes.use('/payments', paymentRoutes);
routes.use('/reviews', reviewRoutes);
routes.use('/analytics', analyticsRoutes);
routes.use('/ai', aiRoutes);
