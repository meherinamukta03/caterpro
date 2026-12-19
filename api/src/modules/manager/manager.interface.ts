export interface ManagerDashboardQuery {
  from?: string;
  to?: string;
}

export interface ManagerBookingQuery {
  status?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface ManagerReportQuery {
  from: string;
  to: string;
  granularity?: 'day' | 'week' | 'month';
}
