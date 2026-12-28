import { Router } from 'express';
import { z } from 'zod';

import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { sendSuccess } from '../../utils/response.js';

import { createCheckout, getPaymentById, handleStripeWebhook, listCustomerPayments } from './payment.service.js';

export const paymentRoutes = Router();
const checkoutSchema = z.object({ bookingId: z.string().regex(/^[a-f\d]{24}$/i) });

paymentRoutes.get('/', authenticate, authorize('CUSTOMER'), asyncHandler(async (req, res) => {
  const payments = await listCustomerPayments(req.user!.id);
  sendSuccess(res, payments, { message: 'Payment history loaded' });
}));

paymentRoutes.get('/:id', authenticate, authorize('CUSTOMER', 'MANAGER', 'ADMIN'), asyncHandler(async (req, res) => {
  const payment = await getPaymentById(req.params.id ?? '', req.user!.id, req.user!.role);
  sendSuccess(res, payment, { message: 'Payment details loaded' });
}));

paymentRoutes.post('/checkout', authenticate, authorize('CUSTOMER'), validate(checkoutSchema), asyncHandler(async (req, res) => {
  const result = await createCheckout(req.body.bookingId, req.user!.id);
  sendSuccess(res, result, { message: 'Stripe Checkout created' });
}));

paymentRoutes.post('/webhook', asyncHandler(async (req, res) => {
  if (!Buffer.isBuffer(req.body)) {
    res.status(400).json({ success: false, error: { code: 'RAW_BODY_REQUIRED', message: 'Stripe webhook requires a raw request body.' } });
    return;
  }
  const result = await handleStripeWebhook(req.body, req.get('stripe-signature'));
  sendSuccess(res, result, { message: 'Stripe event received' });
}));
