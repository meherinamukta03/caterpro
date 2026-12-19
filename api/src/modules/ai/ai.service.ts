export interface AiService {
  chat(input: unknown, userId: string): Promise<unknown>;
  recommend(input: unknown): Promise<unknown>;
  suggestForBooking(bookingId: string, principal: unknown): Promise<unknown>;
  summarizeBooking(input: unknown, principal: unknown): Promise<unknown>;
}
