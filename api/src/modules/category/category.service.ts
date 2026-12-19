export interface CategoryService {
  list(query: unknown): Promise<unknown>;
  getBySlug(slug: string): Promise<unknown>;
  create(input: unknown): Promise<unknown>;
  update(id: string, input: unknown): Promise<unknown>;
  setActive(id: string, isActive: boolean): Promise<unknown>;
}
