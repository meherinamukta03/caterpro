export interface UserService {
  getById(userId: string): Promise<unknown>;
  updateProfile(userId: string, input: unknown): Promise<unknown>;
  list(query: unknown): Promise<unknown>;
  changeRole(userId: string, role: string): Promise<unknown>;
  changeStatus(userId: string, status: string): Promise<unknown>;
}
