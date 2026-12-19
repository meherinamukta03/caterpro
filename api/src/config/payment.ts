import { env } from './env';

export interface PaymentConfig {
  provider?: string;
  apiKey?: string;
  webhookSecret?: string;
  defaultCurrency: string;
}

export const paymentConfig: PaymentConfig = {
  provider: env.paymentProvider,
  apiKey: env.paymentApiKey,
  webhookSecret: env.paymentWebhookSecret,
  defaultCurrency: env.defaultCurrency,
};
