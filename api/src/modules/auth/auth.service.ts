export interface AuthService {
  register(input: unknown): Promise<unknown>;
  login(input: unknown): Promise<unknown>;
  refresh(refreshToken: string): Promise<unknown>;
  logout(sessionId: string): Promise<void>;
  changePassword(userId: string, input: unknown): Promise<void>;
}
