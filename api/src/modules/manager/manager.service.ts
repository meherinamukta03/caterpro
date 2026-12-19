export interface ManagerService {
  getDashboard(query: unknown): Promise<unknown>;
  listBookings(query: unknown): Promise<unknown>;
  listPayments(query: unknown): Promise<unknown>;
  listCustomers(query: unknown): Promise<unknown>;
  getRevenueReport(query: unknown): Promise<unknown>;
  getPackageReport(query: unknown): Promise<unknown>;
}
