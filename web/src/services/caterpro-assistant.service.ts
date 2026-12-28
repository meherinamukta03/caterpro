import { apiClient } from '@/lib/axios';
import type { ApiSuccessEnvelope } from '@/types/domain';

export interface AssistantRecommendation {
  id: string;
  name: string;
  slug: string;
  summary: string;
  pricePerPerson: number;
  currency: string;
  minGuests: number;
  maxGuests: number;
  categoryName: string;
}

export interface AssistantResponse {
  reply: string;
  recommendations?: AssistantRecommendation[];
}

export async function sendAssistantMessage(message: string) {
  const response = await apiClient.post<ApiSuccessEnvelope<AssistantResponse>>(
    '/ai/chat',
    { message },
    { timeout: 45_000 },
  );
  return response.data.data;
}
