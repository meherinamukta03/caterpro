export interface DateRange {
  from: string;
  to: string;
}

export interface RevenuePoint {
  period: string;
  amountMinor: number;
  currency: string;
}

export interface PackagePerformance {
  packageId: string;
  packageName: string;
  bookings: number;
  completed: number;
  cancelled: number;
  revenueMinor: number;
}
