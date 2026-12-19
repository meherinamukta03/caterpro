import type { RequestHandler } from 'express';

export interface AiController {
  chat: RequestHandler;
  recommendations: RequestHandler;
  suggestions: RequestHandler;
  summarizeBooking: RequestHandler;
}
