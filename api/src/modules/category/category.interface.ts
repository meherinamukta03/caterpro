export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  icon?: string | null;
  parentId?: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PublicCategory {
  id: string;
  name: string;
  slug: string;
}

export interface CategoryService {
  listPublic(): Promise<PublicCategory[]>;
  list(query: unknown): Promise<unknown>;
  getBySlug(slug: string): Promise<unknown>;
  create(input: unknown): Promise<unknown>;
  update(id: string, input: unknown): Promise<unknown>;
  setActive(id: string, isActive: boolean): Promise<unknown>;
}
