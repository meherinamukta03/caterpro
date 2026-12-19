import type { UserRole } from '@/types';

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  avatarUrl?: string | null;
  createdAt: string;
}
