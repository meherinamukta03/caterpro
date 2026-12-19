export interface ReviewSummary {
  id: string;
  packageId: string;
  customerName: string;
  rating: number;
  comment?: string;
  createdAt: string;
}
