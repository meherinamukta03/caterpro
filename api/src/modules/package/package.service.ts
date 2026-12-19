export interface PackageService {
  list(query: unknown): Promise<unknown>;
  getBySlug(slug: string): Promise<unknown>;
  create(input: unknown, actorId: string): Promise<unknown>;
  update(id: string, input: unknown): Promise<unknown>;
  setAvailability(id: string, isActive: boolean): Promise<unknown>;
}
