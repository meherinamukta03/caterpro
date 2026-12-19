export interface PaymentService {
  createCheckout(input: unknown, customerId: string): Promise<unknown>;
  list(query: unknown, principal: unknown): Promise<unknown>;
  getById(id: string, principal: unknown): Promise<unknown>;
  getByBooking(bookingId: string, principal: unknown): Promise<unknown>;
  handleProviderEvent(provider: string, payload: unknown): Promise<void>;
}
