import { Schema, model } from 'mongoose';

const reviewSchema = new Schema(
  {
    packageId: { type: Schema.Types.ObjectId, ref: 'Package', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: null },
  },
  { timestamps: true },
);

reviewSchema.index({ packageId: 1, createdAt: -1 });
reviewSchema.index({ customerId: 1 });
reviewSchema.index({ bookingId: 1 }, { sparse: true });

export const ReviewModel = model('Review', reviewSchema);
