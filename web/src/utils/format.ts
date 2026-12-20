export function formatCurrencyMinor(
  amountMinor: number,
  currency: string,
  locale = 'en-BD',
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amountMinor / 100);
}

export function formatPackagePrice(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-BD', {
      style: 'currency',
      currency: currency || 'BDT',
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency || 'BDT'} ${value.toFixed(0)}`;
  }
}

export function formatDate(
  value: string | Date,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat('en-BD', options).format(date);
}
