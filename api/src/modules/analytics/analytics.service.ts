export interface AnalyticsService {
  getOverview(query: unknown): Promise<unknown>;
  getRevenueSeries(query: unknown): Promise<unknown>;
  getPackagePerformance(query: unknown): Promise<unknown>;
}
