import { Schema, model } from 'mongoose';

const paymentSchema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    customerId: { type: String, required: true },
    provider: { type: String, default: null },
    checkoutSessionId: { type: String, default: null },
    providerRef: { type: String, default: null },
    amountMinor: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true },
    status: {
      type: String,
      enum: ['UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED'],
      default: 'UNPAID',
      required: true,
    },
    checkoutUrl: { type: String, default: null },
    paidAt: { type: Date, default: null },
    failureReason: { type: String, default: null },
    idempotencyKeyHash: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

paymentSchema.index({ bookingId: 1, createdAt: -1 });
paymentSchema.index({ provider: 1, providerRef: 1 }, { sparse: true });
paymentSchema.index({ checkoutSessionId: 1 }, { sparse: true, unique: true });
paymentSchema.index({ idempotencyKeyHash: 1 }, { sparse: true, unique: true });
paymentSchema.index({ customerId: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: 1 });

export const PaymentModel = model('Payment', paymentSchema);
