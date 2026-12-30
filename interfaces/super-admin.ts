// Types for the "Super Admin" folder of the Postman collection.
// "priviledges" follows the API's own spelling.

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface DashboardAnalytics {
  total_agencies: number;
  agencies_change: number;
  total_active_agencies: number;
  active_agencies_change: number;
  total_caregivers: number;
  total_active_caregivers: number;
  total_revenue: number;
  revenue_change_percentage: number;
}

export interface RevenueChartData {
  months: string[];
  revenue: number[];
}

/** Amounts are decimal strings. Currencies are never added together. */
export interface BillingSummary {
  revenue: { currency: string; gross: string; refunds: string; net: string }[];
  outstanding: { currency: string; amount: string; count: number }[];
  failed_payments: number;
}

/** Every report answers `{ results: [...] }`, one row per period (and plan or currency). */
export interface Report<T> {
  results: T[];
}

/** A row of any report. Each report fills only its own fields. */
export interface ReportRow {
  period?: string;
  plan_name?: string | null;
  plan__name?: string | null;
  currency?: string;
  gross_revenue?: string;
  invoice_count?: number;
  organizations?: number;
  cancellations?: number;
}

export interface GrowthRow {
  period: string;
  organizations: number;
}

export interface CancellationRow {
  period: string;
  plan__name: string | null;
  cancellations: number;
}

export interface PlanRevenueRow {
  plan_name: string | null;
  currency: string;
  gross_revenue: string;
  invoice_count: number;
}

export interface AuditLog {
  id: string;
  actor: number | string | null;
  actor_email: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  agency: string | null;
  agency_name: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  status: string;
  audience: string;
  agencies: string[];
  publish_at: string | null;
  expires_at: string | null;
  created_by: number | string | null;
  created_at: string;
  updated_at: string;
}

export type AnnouncementPayload = Partial<
  Pick<
    Announcement,
    "title" | "body" | "status" | "audience" | "agencies" | "publish_at" | "expires_at"
  >
>;

export interface AgencyAnalytics {
  total_agencies: number;
  total_active_agencies: number;
}

export interface AgencySummary {
  id: string;
  agency_name: string;
  primary_email: string;
  plan_name: string;
  status: string;
  total_caregivers: number;
  total_clients: number;
  date_joined: string;
  is_suspended?: boolean;
}

export interface AgencyDetails extends AgencySummary {
  agency_type: string | string[] | null;
  address: string | null;
  last_login: string | null;
  last_subscription_payment_date: string | null;
}

export interface AgencyUser {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_login: string | null;
}

export interface AgencySubscription {
  id: string;
  agency: string;
  agency_name: string;
  plan: string | null;
  plan_name: string | null;
  status: string;
  cancel_at_period_end: boolean;
  start_date: string | null;
  end_date: string | null;
  next_billing_date: string | null;
  last_payment_date: string | null;
  created_at: string;
  updated_at: string;
}

export type SubscriptionAction =
  | { action: "change_plan"; plan_id: string }
  | { action: "trial"; plan_id: string; trial_days: number }
  | { action: "cancel"; immediate: boolean }
  | { action: "resume" };

export interface UpdateAgencyPayload {
  is_suspended?: boolean;
  name?: string;
  services_offered?: string[];
  no_of_sites?: number;
}

export interface Priviledge {
  id: string;
  name: string;
  description: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  priviledges: Priviledge[];
  no_of_members: number;
}

export interface RolePayload {
  name: string;
  description: string;
  priviledge_ids: string[];
}

export interface Member {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: string;
  role_name: string;
  role_permissions: Priviledge[];
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface Invitation {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: string;
  role_name: string;
  invited_by: number;
  invited_by_name: string;
  status: string;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
}

export interface PlanFeature {
  id?: string;
  feature_name: string;
  feature_value: string;
}

export interface Plan {
  id: string;
  name: string;
  price: string;
  billing_interval: string;
  description: string | null;
  is_active: boolean;
  features: PlanFeature[];
}

export interface Transaction {
  id: string;
  agency: string | null;
  agency_name: string | null;
  invoice: string | null;
  stripe_id: string;
  kind: string;
  status: string;
  amount: string;
  currency: string;
  reference: string;
  description: string;
  occurred_at: string;
  updated_at: string;
}

export interface Refund {
  id: string;
  status: string;
}

export interface Invoice {
  id: string;
  stripe_invoice_id?: string;
  billed_plan_name?: string;
  attempt_count?: number;
  payment_failed_at?: string | null;
  last_payment_error?: string;
  agency: string;
  agency_name: string;
  amount: string;
  currency: string;
  status: string;
  date_issued: string | null;
  due_date: string | null;
  paid_at: string | null;
  pdf_url: string | null;
  hosted_invoice_url: string | null;
  created_at: string;
}
