import { Router } from 'express';

import { aiRoutes } from '../modules/ai/ai.route';
import { analyticsRoutes } from '../modules/analytics/analytics.route';
import { authRoutes } from '../modules/auth/auth.route';
import { bookingRoutes } from '../modules/booking/booking.route';
import { categoryRoutes } from '../modules/category/category.route';
import { managerRoutes } from '../modules/manager/manager.route';
import { packageRoutes } from '../modules/package/package.route';
import { paymentRoutes } from '../modules/payment/payment.route';
import { reviewRoutes } from '../modules/review/review.route';
import { userRoutes } from '../modules/user/user.route';

export const routes = Router();

routes.use('/auth', authRoutes);
routes.use('/users', userRoutes);
routes.use('/manager', managerRoutes);
routes.use('/packages', packageRoutes);
routes.use('/categories', categoryRoutes);
routes.use('/bookings', bookingRoutes);
routes.use('/payments', paymentRoutes);
routes.use('/reviews', reviewRoutes);
routes.use('/analytics', analyticsRoutes);
routes.use('/ai', aiRoutes);
