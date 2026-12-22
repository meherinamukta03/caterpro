import { apiClient } from '@/lib/axios';
import type { ApiSuccessEnvelope } from '@/types/domain';

export interface AssistantRecommendation {
  id: string;
  reason: string;
  name: string;
  categoryName: string;
  summary: string;
  currency: string;
  basePriceMinor: number;
  pricingType: 'FIXED' | 'PER_PERSON' | null;
  capacity: { minGuests: number; maxGuests: number };
  guestCount: number | null;
  estimatedTotalMinor: number | null;
  menus: Array<{ title: string; items: Array<{ name: string; description: string | null; foodCategory: string }> }>;
  inclusions: string[];
}

export interface AssistantHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantResponse {
  reply: string;
  recommendations: AssistantRecommendation[];
}

export async function sendAssistantMessage(message: string, history: AssistantHistoryTurn[]) {
  const response = await apiClient.post<ApiSuccessEnvelope<AssistantResponse>>('/ai/chat', { message, history });
  return response.data.data;
}
