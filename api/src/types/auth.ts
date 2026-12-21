import type { Role } from '../constants/roles.js';

export interface Principal {
  id: string;
  role: Role;
  sessionId?: string;
  email?: string;
}
