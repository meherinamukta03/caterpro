import { apiClient } from '@/lib/axios';

export interface AccountProfile {
  id: string;
  name: string;
  email: string;
  role: 'CUSTOMER' | 'MANAGER' | 'ADMIN';
  image: string | null;
  phone: string;
  address: string;
  emailVerified: boolean;
  createdAt: string | null;
  businessName?: string;
  businessDescription?: string;
  businessPhone?: string;
  businessAddress?: string;
  businessImage?: string | null;
}

interface SuccessEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

export async function getMyProfile(): Promise<AccountProfile> {
  const response = await apiClient.get<SuccessEnvelope<AccountProfile>>('/users/me/profile');
  return response.data.data;
}

export type ProfileUpdate = Partial<Pick<
  AccountProfile,
  'name' | 'image' | 'phone' | 'address' | 'businessName' | 'businessDescription' | 'businessPhone' | 'businessAddress' | 'businessImage'
>>;

export async function updateMyProfile(values: ProfileUpdate): Promise<AccountProfile> {
  const response = await apiClient.patch<SuccessEnvelope<AccountProfile>>('/users/me/profile', values);
  return response.data.data;
}
