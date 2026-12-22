import { Schema, model } from 'mongoose';

import type { PackageApprovalStatus } from './package.interface.js';

const menuItemSchema = new Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: null },
    imageUrl: { type: String, default: null },
    foodCategory: { type: String, enum: ['Main Course', 'Appetizer', 'Dessert', 'Beverage'], default: 'Main Course' },
  },
  { timestamps: false },
);

const packageMenuSchema = new Schema(
  {
    title: { type: String, required: true },
    items: { type: [menuItemSchema], default: [] },
  },
  { _id: true },
);

const packageImageSchema = new Schema(
  {
    url: { type: String, required: true },
    alt: { type: String, default: null },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: true },
);

const packageSchema = new Schema(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    summary: { type: String, required: true },
    description: { type: String, default: null },
    basePriceMinor: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true },
    pricing: {
      type: { type: String, enum: ['FIXED', 'PER_PERSON'], required: true },
      minGuests: { type: Number, default: null },
      maxGuests: { type: Number, default: null },
      extraGuestPriceMinor: { type: Number, default: null },
    },
    inclusions: { type: [String], default: [] },
    exclusions: { type: [String], default: [] },
    menus: { type: [packageMenuSchema], default: [] },
    images: { type: [packageImageSchema], default: [] },
    capacity: {
      minGuests: { type: Number, required: true },
      maxGuests: { type: Number, required: true },
    },
    leadTimeHours: { type: Number, required: true, min: 0 },
    durationHours: { type: Number, default: null },
    serviceAreas: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    availability: {
      isActive: { type: Boolean, default: true },
      unavailableDates: { type: [Date], default: [] },
      weeklyBlackout: { type: [Number], default: [] },
    },
    rating: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 },
    },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'] satisfies PackageApprovalStatus[],
      default: 'PENDING',
    },
    isFeatured: { type: Boolean, default: false },
    featuredRank: { type: Number, default: 0 },
    createdBy: { type: String, required: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

packageSchema.index({
  isFeatured: 1,
  approvalStatus: 1,
  'availability.isActive': 1,
  deletedAt: 1,
  featuredRank: -1,
  createdAt: -1,
});
packageSchema.index({
  approvalStatus: 1,
  'availability.isActive': 1,
  deletedAt: 1,
  createdAt: -1,
});
packageSchema.index({ categoryId: 1, 'availability.isActive': 1, deletedAt: 1 });
packageSchema.index({ basePriceMinor: 1 });
packageSchema.index({ tags: 1 });
packageSchema.index({ name: 'text', summary: 'text', tags: 'text' });

export const PackageModel = model('Package', packageSchema);
