import { Router } from 'express';
import { z } from 'zod';

import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { AppError } from '../../utils/app-error.js';
import { sendSuccess } from '../../utils/response.js';
import { changeManagedBookingStatus } from '../booking/booking.service.js';
import { changeStatusSchema } from '../booking/booking.validation.js';
import { packageService } from '../package/package.service.js';
import { createPackageSchema, updatePackageSchema } from '../package/package.validation.js';

import { getManagerBooking, getManagerDashboard, listManagerBookings, listManagerEvents, listManagerPayments } from './manager.service.js';

export const managerRoutes = Router();
managerRoutes.use(authenticate, authorize('MANAGER'));

managerRoutes.get('/dashboard', asyncHandler(async (req, res) => {
  sendSuccess(res, await getManagerDashboard(req.user!.id), { message: 'Manager dashboard loaded' });
}));

managerRoutes.get('/packages', asyncHandler(async (req, res) => {
  sendSuccess(res, await packageService.listManagedPackages(req.user!.id), { message: 'Manager packages loaded' });
}));
managerRoutes.post('/packages', validate(createPackageSchema), asyncHandler(async (req, res) => {
  const result = await packageService.createManagedPackage(req.body, req.user!.id);
  sendSuccess(res, result, { message: 'Package created and submitted for approval', status: 201 });
}));
managerRoutes.get('/packages/:id', asyncHandler(async (req, res) => {
  sendSuccess(res, await packageService.getManagedPackage(req.params.id ?? '', req.user!.id), { message: 'Manager package loaded' });
}));
managerRoutes.patch('/packages/:id', validate(updatePackageSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await packageService.updateManagedPackage(req.params.id ?? '', req.body, req.user!.id), { message: 'Package updated and resubmitted for approval' });
}));
managerRoutes.delete('/packages/:id', asyncHandler(async (req, res) => {
  sendSuccess(res, await packageService.deleteManagedPackage(req.params.id ?? '', req.user!.id), { message: 'Package archived' });
}));

managerRoutes.get('/bookings', asyncHandler(async (req, res) => {
  const parsed = z.object({ status: z.enum(['PENDING', 'CONFIRMED', 'PREPARATION', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED']).optional() }).safeParse(req.query);
  if (!parsed.success) throw new AppError('Invalid booking filter.', 400, 'VALIDATION_ERROR');
  sendSuccess(res, await listManagerBookings(req.user!.id, parsed.data.status), { message: 'Manager bookings loaded' });
}));
managerRoutes.get('/bookings/:id', asyncHandler(async (req, res) => {
  sendSuccess(res, await getManagerBooking(req.user!.id, req.params.id ?? ''), { message: 'Manager booking loaded' });
}));
managerRoutes.patch('/bookings/:id/status', validate(changeStatusSchema), asyncHandler(async (req, res) => {
  const result = await changeManagedBookingStatus(req.params.id ?? '', req.body.status, req.user!.id, false, req.body.note);
  sendSuccess(res, result, { message: 'Booking status updated' });
}));

managerRoutes.get('/events', asyncHandler(async (req, res) => {
  const parsed = z.object({ group: z.enum(['pending', 'upcoming', 'ongoing', 'completed']).default('pending') }).safeParse(req.query);
  if (!parsed.success) throw new AppError('Invalid event filter.', 400, 'VALIDATION_ERROR');
  sendSuccess(res, await listManagerEvents(req.user!.id, parsed.data.group), { message: 'Manager events loaded' });
}));

managerRoutes.get('/payments', asyncHandler(async (req, res) => {
  sendSuccess(res, await listManagerPayments(req.user!.id), { message: 'Manager payment history loaded' });
}));
