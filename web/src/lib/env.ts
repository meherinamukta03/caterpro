export function getApiBaseUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_API_BASE_URL;
}

export function getAppUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_APP_URL;
}

export function getDefaultCurrency(): string {
  return process.env.NEXT_PUBLIC_DEFAULT_CURRENCY ?? 'BDT';
}

export function isAiEnabled(): boolean {
  return process.env.NEXT_PUBLIC_AI_ENABLED === 'true';
}
