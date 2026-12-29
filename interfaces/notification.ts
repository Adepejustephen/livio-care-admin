export interface AppNotification {
  id: string;
  kind: string;
  data: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
}

export interface NotificationPage {
  status: boolean;
  count: number;
  data: AppNotification[];
}
