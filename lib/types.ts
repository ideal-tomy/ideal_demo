export type Organization = {
  id: string;
  name: string;
  plan_type: string;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  created_at: string;
};

export type Profile = {
  id: string;
  organization_id: string;
  display_name: string | null;
  role: string;
  line_user_id?: string | null;
  created_at: string;
};

export type Client = {
  id: string;
  organization_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  legal_name: string | null;
  primary_website: string | null;
  billing_notes: string | null;
  billing_postal_code: string | null;
  billing_address: string | null;
  billing_recipient: string | null;
  contract_status: string | null;
  notes: string | null;
  last_contact_at: string | null;
  created_at: string;
};

export type ClientContact = {
  id: string;
  organization_id: string;
  client_id: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  line_id: string | null;
  is_primary: boolean;
  is_billing: boolean;
  notes: string | null;
  created_at: string;
};

export type ClientDomain = {
  id: string;
  organization_id: string;
  client_id: string;
  hostname: string;
  environment: string;
  registrar: string | null;
  expires_at: string | null;
  ssl_expires_at: string | null;
  dns_managed_by: string | null;
  status: string;
  notes: string | null;
  created_at: string;
};

export type ClientServiceProvider =
  | "cloudflare"
  | "vercel"
  | "github"
  | "supabase"
  | "stripe"
  | "other";

export type ClientServiceType =
  | "hosting"
  | "dns"
  | "cdn"
  | "repo"
  | "cms"
  | "analytics"
  | "login"
  | "saas"
  | "other";

export type ClientService = {
  id: string;
  organization_id: string;
  client_id: string;
  label: string;
  url: string | null;
  username: string | null;
  password_hint: string | null;
  category: string;
  provider: ClientServiceProvider | string | null;
  service_type: ClientServiceType | string;
  account_name: string | null;
  admin_url: string | null;
  login_url: string | null;
  related_domain_id: string | null;
  plan: string | null;
  monthly_cost: number | null;
  renews_at: string | null;
  metadata: Record<string, unknown>;
  notes: string | null;
  created_at: string;
};

export type ClientListItem = Client & {
  domainCount: number;
  serviceCount: number;
  openTaskCount: number;
  primaryDomain: string | null;
  serviceProviders: string[];
};

export type Task = {
  id: string;
  organization_id: string;
  client_id: string | null;
  title: string;
  description: string | null;
  due_date: string | null;
  priority: number;
  importance: number;
  status: string;
  is_outsourced: boolean;
  assigned_to: string | null;
  source: string;
  external_ref: string | null;
  created_at: string;
  completed_at: string | null;
};

export type TaskWithClient = Task & {
  clients: Pick<Client, "name"> | null;
};

export type ParsedQuickAdd = {
  title: string;
  client_name: string | null;
  due_date: string | null;
  priority: 1 | 2 | 3 | null;
  is_outsourced: boolean;
};

export type QuickAddParsedResult = {
  title: string;
  client_name: string | null;
  client_id: string | null;
  client_matched: boolean;
  due_date: string | null;
  priority: number;
  is_outsourced: boolean;
  status: string;
};

export type DashboardSummary = {
  activeCount: number;
  overdueCount: number;
  inboxCount: number;
  todoCount: number;
};

export type CalendarEventSummary = {
  id: string;
  summary: string;
  start: string;
  end: string;
};

export type UnrepliedThread = {
  threadId: string;
  subject: string;
  from: string;
  fromEmail: string;
  snippet: string;
  internalDate: string;
  clientId: string | null;
};

export type GoogleSyncState = {
  profile_id: string;
  organization_id: string;
  unreplied_count: number;
  unreplied_threads: UnrepliedThread[] | null;
  calendar_events: CalendarEventSummary[] | null;
  tasks_imported: number;
  synced_at: string;
};

export type Document = {
  id: string;
  organization_id: string;
  client_id: string | null;
  template_id: string | null;
  doc_type: string;
  status: string;
  document_number: string | null;
  title: string | null;
  payload: Record<string, unknown>;
  period_label: string | null;
  amount: number | null;
  due_date: string | null;
  storage_path: string | null;
  issued_at: string | null;
  gmail_draft_id: string | null;
  sent_at: string | null;
  created_at: string;
};

export type DocumentWithClient = Document & {
  clients: Pick<Client, "name"> | null;
};

export type IssuerProfile = {
  id: string;
  organization_id: string;
  company_name: string;
  representative_name: string | null;
  postal_code: string | null;
  address: string | null;
  invoice_reg_number: string | null;
  bank_name: string | null;
  bank_branch: string | null;
  bank_account_type: string | null;
  bank_account_number: string | null;
  bank_account_holder: string | null;
  default_notes: string[] | null;
  created_at: string;
};

export type DocumentTemplate = {
  id: string;
  organization_id: string;
  client_id: string | null;
  doc_type: string;
  layout_key: string;
  name: string;
  default_payload: Record<string, unknown>;
  email_template: { subject: string; body: string } | null;
  recurrence: {
    frequency: string;
    issue_day_of_month: number;
    payment_due_day_of_month?: number;
    timezone?: string;
  } | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type MoneyAlertData = {
  draftCount: number;
  sentCount: number;
  overdueCount: number;
  unrepliedCount: number;
  items: Array<{
    id: string;
    clientName: string | null;
    docType: string;
    status: string;
    amount: number | null;
    dueDate: string | null;
    title: string | null;
    documentNumber: string | null;
  }>;
};

export type ClientStripItem = {
  id: string;
  name: string;
  openTaskCount: number;
  lastContactAt: string | null;
  documentStatus: string | null;
};

export type AiBriefing = {
  id: string;
  organization_id: string;
  profile_id: string;
  briefing_date: string;
  summary: string;
  payload: Record<string, unknown> | null;
  created_at: string;
};

export type Invitation = {
  id: string;
  organization_id: string;
  email: string;
  role: string;
  token: string;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
};

export const GOOGLE_OAUTH_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/tasks",
].join(" ");
