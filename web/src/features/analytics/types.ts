export interface DashboardMetric {
  key: string;
  label: string;
  value: number;
  unit?: 'count' | 'currency';
  currency?: string;
}

export interface RevenueDataPoint {
  period: string;
  amountMinor: number;
  currency: string;
}

export interface PackagePerformanceRow {
  packageId: string;
  packageName: string;
  bookings: number;
  completed: number;
  cancelled: number;
  revenueMinor: number;
  currency: string;
}
