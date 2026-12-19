import type { Role } from '../constants/roles';

export interface Principal {
  id: string;
  role: Role;
  sessionId?: string;
}
