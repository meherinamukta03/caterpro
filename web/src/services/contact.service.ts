import { isAxiosError } from 'axios';

import { API_ROUTES } from '@/constants/routes';
import { apiClient } from '@/lib/axios';
import type {
  ApiSuccessEnvelope,
  ContactMessageInput,
  ContactSubmissionResult,
} from '@/types/domain';

interface ContactErrorBody {
  message?: string;
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[]>;
  };
}

export class ContactApiError extends Error {
  readonly status?: number;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(message: string, status?: number, fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = 'ContactApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export async function submitContactMessage(
  payload: ContactMessageInput,
): Promise<ContactSubmissionResult> {
  try {
    const { data } = await apiClient.post<ApiSuccessEnvelope<ContactSubmissionResult>>(
      API_ROUTES.CONTACT,
      payload,
    );

    return data.data;
  } catch (error) {
    if (isAxiosError<ContactErrorBody>(error)) {
      if (error.response?.status === 400) {
        throw new ContactApiError(
          'Please check the highlighted fields and try again.',
          400,
          error.response.data?.error?.details,
        );
      }

      if (error.response) {
        throw new ContactApiError(
          error.response.data?.error?.message ??
            'We could not save your message right now. Please try again shortly.',
          error.response.status,
        );
      }

      throw new ContactApiError('Unable to reach the contact service. Check your connection and try again.');
    }

    throw new ContactApiError('Something went wrong. Please try again.');
  }
}
