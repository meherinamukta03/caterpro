import Stripe from 'stripe';

import { env } from './env.js';

let stripe: Stripe | undefined;

export function getStripe(): Stripe {
  if (!env.stripeSecretKey) throw new Error('Stripe checkout is not configured.');
  stripe ??= new Stripe(env.stripeSecretKey);
  return stripe;
}

export function getStripeWebhookSecret(): string | undefined {
  return env.stripeWebhookSecret;
}
