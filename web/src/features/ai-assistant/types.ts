export type AssistantRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: AssistantRole;
  content: string;
  createdAt: string;
}

export interface AssistantRecommendation {
  packageId: string;
  name: string;
  slug: string;
  reason: string;
  score: number;
}

export interface AssistantChatRequest {
  message: string;
  conversationId?: string | null;
}
