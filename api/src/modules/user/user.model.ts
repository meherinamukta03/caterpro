import { Schema, model } from 'mongoose';

const addressSchema = new Schema(
  {
    line1: { type: String, required: true },
    line2: { type: String, default: null },
    city: { type: String, required: true },
    state: { type: String, default: null },
    postalCode: { type: String, default: null },
    country: { type: String, required: true },
  },
  { _id: false },
);

const preferencesSchema = new Schema(
  {
    currency: { type: String, required: true },
    locale: { type: String, required: true },
    notifications: {
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: false },
    },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, default: null },
    role: {
      type: String,
      enum: ['CUSTOMER', 'MANAGER', 'ADMIN'],
      default: 'CUSTOMER',
      required: true,
    },
    status: { type: String, enum: ['ACTIVE', 'SUSPENDED'], default: 'ACTIVE', required: true },
    emailVerifiedAt: { type: Date, default: null },
    avatarUrl: { type: String, default: null },
    address: { type: addressSchema, default: null },
    preferences: { type: preferencesSchema, required: true },
    lastLoginAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, status: 1 });
userSchema.index({ deletedAt: 1 }, { sparse: true });

export const UserModel = model('User', userSchema);
