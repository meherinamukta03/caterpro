import type { Role } from '../../constants/roles.js';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthPrincipal {
  id: string;
  email: string;
  role: Role;
}

export interface RefreshTokenRecord {
  userId: string;
  tokenHash: string;
  sessionId: string;
  familyId: string;
  expiresAt: Date;
  revokedAt?: Date | null;
  replacedBy?: string | null;
}
