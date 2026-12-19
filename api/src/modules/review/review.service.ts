export interface ReviewService {
  list(query: unknown): Promise<unknown>;
  getById(id: string): Promise<unknown>;
  create(input: unknown, customerId: string): Promise<unknown>;
  update(id: string, input: unknown, customerId: string): Promise<unknown>;
  remove(id: string, customerId: string): Promise<void>;
}
