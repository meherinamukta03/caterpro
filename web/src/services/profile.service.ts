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

export const PROFILE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PROFILE_IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/avif';
const profileImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

export async function uploadMyProfileImage(file: File): Promise<string> {
  if (!profileImageTypes.has(file.type)) throw new Error('Choose a JPEG, PNG, WebP, or AVIF image.');
  if (file.size === 0 || file.size > PROFILE_IMAGE_MAX_BYTES) throw new Error('Choose an image smaller than 5 MB.');
  const response = await apiClient.put<SuccessEnvelope<{ image: string }>>('/users/me/profile-image', file, {
    headers: { 'Content-Type': file.type },
  });
  return response.data.data.image;
}
