export interface BookingService {
  create(input: unknown, customerId: string): Promise<unknown>;
  list(query: unknown, principal: unknown): Promise<unknown>;
  getById(id: string, principal: unknown): Promise<unknown>;
  update(id: string, input: unknown, principal: unknown): Promise<unknown>;
  changeStatus(id: string, status: string, actorId: string): Promise<unknown>;
  cancel(id: string, input: unknown, actorId: string): Promise<unknown>;
  reschedule(id: string, input: unknown, actorId: string): Promise<unknown>;
}
