export interface ChatMessageRecord {
  role: 'system' | 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export interface AiConversationRecord {
  id: string;
  userId: string;
  bookingId?: string | null;
  title?: string | null;
  messages: ChatMessageRecord[];
  tokensUsed?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface RecommendationInput {
  eventType: string;
  guestCount: number;
  preferredDate?: string;
  city?: string;
  budgetMinor?: number;
  currency: string;
  preferences?: string[];
}
