import type { Role } from '../../constants/roles.js';

export interface UserAddress {
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode?: string;
  country: string;
}

export interface UserPreferences {
  currency: string;
  locale: string;
  notifications: {
    email: boolean;
    sms: boolean;
  };
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  status: 'ACTIVE' | 'SUSPENDED';
  avatarUrl?: string | null;
  address?: UserAddress | null;
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}
