import { Schema, model } from 'mongoose';

const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: null },
    imageUrl: { type: String, default: null },
    icon: { type: String, default: null },
    parentId: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

categorySchema.index({ parentId: 1, sortOrder: 1 });
categorySchema.index({ isActive: 1, sortOrder: 1 });
categorySchema.index({ deletedAt: 1 }, { sparse: true });

export const CategoryModel = model('Category', categorySchema);
