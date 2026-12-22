import { Router } from 'express';
import { z } from 'zod';

import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { AppError } from '../../utils/app-error.js';
import { sendSuccess } from '../../utils/response.js';

import {
  cancelCustomerBooking,
  changeManagedBookingStatus,
  createBooking,
  getCustomerBooking,
  getCustomerDashboard,
  listCustomerBookings,
} from './booking.service.js';
import { cancelBookingSchema, changeStatusSchema, createBookingSchema } from './booking.validation.js';

export const bookingRoutes = Router();

const customerOnly = [authenticate, authorize('CUSTOMER')] as const;
const listQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
});

bookingRoutes.get('/customer/dashboard', ...customerOnly, asyncHandler(async (req, res) => {
  const data = await getCustomerDashboard(req.user!.id);
  sendSuccess(res, data, { message: 'Customer dashboard loaded' });
}));

bookingRoutes.get('/', ...customerOnly, asyncHandler(async (req, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) throw new AppError('Invalid booking query.', 400, 'VALIDATION_ERROR', parsed.error.flatten());
  const query = parsed.data;
  const data = await listCustomerBookings(req.user!.id, query.page, query.limit);
  sendSuccess(res, data.items, { message: 'Customer bookings loaded', meta: data.meta });
}));

bookingRoutes.post('/', ...customerOnly, validate(createBookingSchema), asyncHandler(async (req, res) => {
  const booking = await createBooking(req.body, req.user!.id);
  sendSuccess(res, booking, { message: 'Booking request submitted', status: 201 });
}));

bookingRoutes.patch('/:id/cancel', ...customerOnly, validate(cancelBookingSchema), asyncHandler(async (req, res) => {
  const booking = await cancelCustomerBooking(req.params.id ?? '', req.user!.id, req.body.reason);
  sendSuccess(res, booking, { message: 'Booking cancelled' });
}));

bookingRoutes.patch('/manager/:id/status', authenticate, authorize('MANAGER', 'ADMIN'), validate(changeStatusSchema), asyncHandler(async (req, res) => {
  const booking = await changeManagedBookingStatus(req.params.id ?? '', req.body.status, req.user!.id, req.user!.role === 'ADMIN', req.body.note);
  sendSuccess(res, booking, { message: 'Booking status updated' });
}));

bookingRoutes.get('/:id', ...customerOnly, asyncHandler(async (req, res) => {
  const booking = await getCustomerBooking(req.params.id ?? '', req.user!.id);
  sendSuccess(res, booking, { message: 'Booking details loaded' });
}));
