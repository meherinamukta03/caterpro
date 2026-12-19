export type NotificationKind = 'BOOKING' | 'PAYMENT' | 'SYSTEM' | 'REVIEW';

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  readAt?: string | null;
  createdAt: string;
}
