import { Schema, model } from 'mongoose';

const timelineEntrySchema = new Schema(
  {
    status: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'PREPARATION', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED'],
      required: true,
    },
    at: { type: Date, required: true, default: Date.now },
    by: { type: String, required: true },
    note: { type: String, default: null },
  },
  { _id: true },
);

const bookingSchema = new Schema(
  {
    bookingNumber: { type: String, required: true, unique: true },
    // BetterAuth owns user records and uses string IDs.
    customerId: { type: String, required: true },
    packageId: { type: Schema.Types.ObjectId, ref: 'Package', required: true },
    packageSnapshot: {
      name: { type: String, required: true },
      basePriceMinor: { type: Number, required: true },
      currency: { type: String, required: true },
    },
    event: {
      name: { type: String, required: true },
      type: {
        type: String,
        enum: ['WEDDING', 'CORPORATE', 'BIRTHDAY', 'ANNIVERSARY', 'ENGAGEMENT', 'FAMILY_GATHERING', 'OTHER'],
        required: true,
      },
      date: { type: Date, required: true },
      startTime: { type: String, required: true },
      endTime: { type: String, default: null },
      venue: { type: String, required: true },
      guestCount: { type: Number, required: true, min: 1 },
      notes: { type: String, default: null },
    },
    pricing: {
      currency: { type: String, required: true },
      unitPriceMinor: { type: Number, required: true },
      quantity: { type: Number, required: true },
      subtotalMinor: { type: Number, required: true },
      discountMinor: { type: Number, default: 0 },
      taxMinor: { type: Number, default: 0 },
      serviceFeeMinor: { type: Number, default: 0 },
      totalMinor: { type: Number, required: true },
    },
    status: {
      type: String,
      enum: ['PENDING', 'CONFIRMED', 'PREPARATION', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED'],
      default: 'PENDING',
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED'],
      default: 'UNPAID',
      required: true,
    },
    paymentId: { type: Schema.Types.ObjectId, ref: 'Payment', default: null },
    assignedManagerId: { type: String, default: null },
    contact: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: { type: String, required: true },
    },
    timeline: { type: [timelineEntrySchema], default: [] },
    cancellation: {
      reason: { type: String, default: null },
      cancelledAt: { type: Date, default: null },
      cancelledBy: { type: String, default: null },
      refundAmountMinor: { type: Number, default: null },
    },
    issueReport: {
      reason: { type: String, default: null },
      reportedBy: { type: String, default: null },
      reportedAt: { type: Date, default: null },
      resolution: { type: String, default: null },
      resolvedBy: { type: String, default: null },
      resolvedAt: { type: Date, default: null },
      status: { type: String, enum: ['OPEN', 'RESOLVED'], default: null },
    },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

bookingSchema.index({ customerId: 1, createdAt: -1 });
bookingSchema.index({ packageId: 1, 'event.date': 1 });
bookingSchema.index({ status: 1, 'event.date': 1 });
bookingSchema.index({ assignedManagerId: 1, status: 1 });
bookingSchema.index({ deletedAt: 1 }, { sparse: true });

export const BookingModel = model('Booking', bookingSchema);
