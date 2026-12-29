import { Types } from 'mongoose';

import { env } from '../../config/env.js';
import { getStripe, getStripeWebhookSecret } from '../../config/payment.js';
import { AppError } from '../../utils/app-error.js';
import { BookingModel } from '../booking/booking.model.js';

import { PaymentModel } from './payment.model.js';

interface BookingForPayment {
  _id: Types.ObjectId;
  bookingNumber: string;
  customerId: string;
  status: string;
  paymentStatus: string;
  paymentId?: Types.ObjectId | null;
  packageSnapshot: { name: string };
  pricing: { totalMinor: number; currency: string };
  contact: { email: string };
}

function configuredStripe() {
  try { return getStripe(); }
  catch (error) {
    console.error('[Stripe] Configuration error:', error);
    throw new AppError('Stripe payments are not configured. Please contact support.', 503, 'PAYMENTS_UNAVAILABLE');
  }
}

export async function createCheckout(bookingId: string, customerId: string) {
  if (!Types.ObjectId.isValid(bookingId)) throw new AppError('Booking not found.', 404, 'NOT_FOUND');
  const stripe = configuredStripe();
  if (!getStripeWebhookSecret()) throw new AppError('Stripe webhook verification is not configured.', 503, 'PAYMENTS_UNAVAILABLE');

  const booking = await BookingModel.findOne({ _id: bookingId, customerId, deletedAt: null }).lean() as unknown as BookingForPayment | null;
  if (!booking) throw new AppError('Booking not found.', 404, 'NOT_FOUND');
  if (booking.status !== 'COMPLETED') throw new AppError('Payment is available after your event is marked completed.', 409, 'PAYMENT_NOT_ELIGIBLE');
  if (booking.paymentStatus === 'PAID') throw new AppError('This booking has already been paid.', 409, 'ALREADY_PAID');
  if (booking.pricing.totalMinor < 1) throw new AppError('This booking has no payable amount.', 400, 'INVALID_PAYMENT_AMOUNT');

  if (booking.paymentStatus === 'PENDING') {
    const pending = await PaymentModel.findOne({ bookingId: booking._id, customerId, status: 'PENDING' }).sort({ createdAt: -1 }).lean();
    if (pending?.checkoutUrl) return { checkoutUrl: pending.checkoutUrl };
    throw new AppError('A checkout attempt is already being prepared. Please try again shortly.', 409, 'CHECKOUT_IN_PROGRESS');
  }

  const reserved = await BookingModel.findOneAndUpdate(
    { _id: booking._id, customerId, status: 'COMPLETED', paymentStatus: { $in: ['UNPAID', 'FAILED'] } },
    { $set: { paymentStatus: 'PENDING' } },
    { returnDocument: 'after' },
  ).lean();
  if (!reserved) throw new AppError('Payment is no longer available for this booking.', 409, 'PAYMENT_NOT_ELIGIBLE');

  let payment;
  try {
    payment = await PaymentModel.create({
      bookingId: booking._id,
      customerId,
      provider: 'STRIPE',
      amountMinor: booking.pricing.totalMinor,
      currency: booking.pricing.currency.toLowerCase(),
      status: 'PENDING',
    });
  } catch (error) {
    console.error('[Payment] Failed to create payment record for booking:', {
      bookingId: String(booking._id),
      customerId,
      error,
    });
    await BookingModel.updateOne({ _id: booking._id, paymentStatus: 'PENDING' }, { $set: { paymentStatus: 'UNPAID' } });
    throw error;
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      allowed_payment_method_types: ['card'],
      customer_email: booking.contact.email,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: booking.pricing.currency.toLowerCase(),
          unit_amount: booking.pricing.totalMinor,
          product_data: { name: `${booking.packageSnapshot.name} — ${booking.bookingNumber}` },
        },
      }],
      metadata: { bookingId: String(booking._id), customerId, paymentId: String(payment._id) },
      payment_intent_data: { metadata: { bookingId: String(booking._id), customerId, paymentId: String(payment._id) } },
      success_url: `${env.clientUrl}/dashboard/customer/payments?payment=success&booking=${booking.bookingNumber}`,
      cancel_url: `${env.clientUrl}/dashboard/customer/bookings/${booking._id}?payment=cancelled`,
    }, { idempotencyKey: `booking-${booking._id}-payment-${payment._id}` });

    if (!session.url) throw new Error('Stripe did not return a Checkout URL.');
    await PaymentModel.updateOne({ _id: payment._id }, { $set: { checkoutSessionId: session.id, checkoutUrl: session.url } });
    await BookingModel.updateOne({ _id: booking._id, customerId }, { $set: { paymentId: payment._id } });
    return { checkoutUrl: session.url };
  } catch (error) {
    console.error('[Stripe] Checkout session creation failed:', {
      bookingId: String(booking._id),
      paymentId: String(payment._id),
      customerId,
      error,
    });
    await PaymentModel.updateOne({ _id: payment._id, status: 'PENDING' }, { $set: { status: 'FAILED', failureReason: 'Checkout session creation failed.' } });
    await BookingModel.updateOne({ _id: booking._id, paymentStatus: 'PENDING' }, { $set: { paymentStatus: 'UNPAID', paymentId: null } });
    throw new AppError('Stripe could not start checkout. Please try again.', 502, 'STRIPE_CHECKOUT_FAILED');
  }
}

export async function listCustomerPayments(customerId: string) {
  const payments = await PaymentModel.find({ customerId }).sort({ createdAt: -1 }).limit(100).lean();
  const bookingIds = payments.map((payment) => payment.bookingId);
  const bookings = await BookingModel.find({ _id: { $in: bookingIds }, customerId })
    .select('bookingNumber packageSnapshot.name event.date pricing.totalMinor')
    .lean();
  const bookingById = new Map(bookings.map((booking) => [String(booking._id), booking]));

  return payments.map((payment) => {
    const booking = bookingById.get(String(payment.bookingId));
    return {
      id: String(payment._id),
      bookingId: String(payment.bookingId),
      bookingNumber: booking?.bookingNumber ?? '',
      packageName: booking?.packageSnapshot?.name ?? 'Catering package',
      eventDate: booking?.event?.date ?? null,
      provider: payment.provider,
      transactionId: payment.providerRef,
      amountMinor: payment.amountMinor,
      currency: payment.currency,
      status: payment.status,
      paidAt: payment.paidAt,
      createdAt: payment.createdAt,
    };
  });
}

export async function getPaymentById(paymentId: string, actorId: string, actorRole: string) {
  if (!Types.ObjectId.isValid(paymentId)) throw new AppError('Payment not found.', 404, 'NOT_FOUND');
  const payment = await PaymentModel.findById(paymentId).lean();
  if (!payment) throw new AppError('Payment not found.', 404, 'NOT_FOUND');

  const booking = await BookingModel.findById(payment.bookingId)
    .select('bookingNumber customerId assignedManagerId packageSnapshot.name event.date')
    .lean();

  if (actorRole === 'CUSTOMER' && payment.customerId !== actorId) {
    throw new AppError('Payment not found.', 404, 'NOT_FOUND');
  }
  if (actorRole === 'MANAGER' && booking?.assignedManagerId !== actorId) {
    throw new AppError('Payment not found.', 404, 'NOT_FOUND');
  }

  return {
    id: String(payment._id),
    bookingId: String(payment.bookingId),
    bookingNumber: booking?.bookingNumber ?? '',
    packageName: booking?.packageSnapshot?.name ?? 'Catering package',
    eventDate: booking?.event?.date ?? null,
    provider: payment.provider,
    transactionId: payment.providerRef ?? null,
    amountMinor: payment.amountMinor,
    currency: payment.currency,
    status: payment.status,
    paidAt: payment.paidAt ?? null,
    createdAt: payment.createdAt,
  };
}

export async function handleStripeWebhook(rawBody: Buffer, signature: string | undefined) {
  const stripe = configuredStripe();
  const secret = getStripeWebhookSecret();
  if (!secret) throw new AppError('Stripe webhook verification is not configured.', 503, 'PAYMENTS_UNAVAILABLE');
  if (!signature) throw new AppError('Stripe signature is required.', 400, 'STRIPE_SIGNATURE_REQUIRED');

  let event;
  try { event = stripe.webhooks.constructEvent(rawBody, signature, secret); }
  catch (error) {
    console.error('[Stripe] Webhook signature verification failed:', error);
    throw new AppError('Stripe webhook signature is invalid.', 400, 'STRIPE_SIGNATURE_INVALID');
  }

  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    const session = event.data.object;
    if (session.payment_status !== 'paid') return { received: true };
    const { paymentId, bookingId, customerId } = session.metadata ?? {};
    if (!paymentId || !bookingId || !customerId || !Types.ObjectId.isValid(paymentId) || !Types.ObjectId.isValid(bookingId)) {
      throw new AppError('Stripe Checkout metadata is invalid.', 400, 'STRIPE_METADATA_INVALID');
    }
    const payment = await PaymentModel.findOne({ _id: paymentId, bookingId, customerId, provider: 'STRIPE', checkoutSessionId: session.id, status: 'PENDING' });
    if (!payment) return { received: true };
    if (session.amount_total !== payment.amountMinor || session.currency?.toLowerCase() !== payment.currency.toLowerCase()) {
      throw new AppError('Stripe payment amount does not match the booking.', 400, 'STRIPE_AMOUNT_MISMATCH');
    }

    const updatedPayment = await PaymentModel.findOneAndUpdate(
      { _id: payment._id, status: 'PENDING' },
      { $set: { status: 'PAID', paidAt: new Date(), providerRef: typeof session.payment_intent === 'string' ? session.payment_intent : session.id, amountMinor: session.amount_total } },
      { returnDocument: 'after' },
    );
    if (!updatedPayment) return { received: true };
    await BookingModel.updateOne(
      { _id: bookingId, customerId, status: 'COMPLETED', paymentStatus: 'PENDING' },
      { $set: { paymentStatus: 'PAID', paymentId: payment._id } },
    );
  }

  if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
    const session = event.data.object;
    const paymentId = session.metadata?.paymentId;
    const bookingId = session.metadata?.bookingId;
    if (paymentId && bookingId && Types.ObjectId.isValid(paymentId) && Types.ObjectId.isValid(bookingId)) {
      const payment = await PaymentModel.findOneAndUpdate(
        { _id: paymentId, checkoutSessionId: session.id, status: 'PENDING' },
        { $set: { status: 'FAILED', failureReason: 'Checkout session expired.' } },
        { returnDocument: 'after' },
      );
      if (payment) await BookingModel.updateOne({ _id: bookingId, paymentId: payment._id, paymentStatus: 'PENDING' }, { $set: { paymentStatus: 'UNPAID', paymentId: null } });
    }
  }

  return { received: true };
}
