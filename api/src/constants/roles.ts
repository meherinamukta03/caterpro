export const ROLES = ['CUSTOMER', 'MANAGER', 'ADMIN'] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: 'Customer',
  MANAGER: 'Catering Manager',
  ADMIN: 'Admin',
};
