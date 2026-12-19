import { Schema, model } from 'mongoose';

const messageSchema = new Schema(
  {
    role: { type: String, enum: ['system', 'user', 'assistant'], required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const conversationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    title: { type: String, default: null },
    messages: { type: [messageSchema], default: [] },
    contextSnapshot: { type: Schema.Types.Mixed, default: null },
    tokensUsed: { type: Number, default: null },
  },
  { timestamps: true },
);

conversationSchema.index({ userId: 1, updatedAt: -1 });
conversationSchema.index({ bookingId: 1 }, { sparse: true });

export const AiConversationModel = model('AiConversation', conversationSchema);
