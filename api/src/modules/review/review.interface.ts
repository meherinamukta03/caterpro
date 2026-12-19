export interface ReviewRecord {
  id: string;
  packageId: string;
  customerId: string;
  bookingId?: string | null;
  rating: number;
  comment?: string | null;
  createdAt: string;
  updatedAt: string;
}
