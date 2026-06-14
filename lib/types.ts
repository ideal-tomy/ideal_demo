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
  contract_status: string | null;
  notes: string | null;
  last_contact_at: string | null;
  created_at: string;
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

export type ClientAsset = {
  id: string;
  organization_id: string;
  client_id: string;
  label: string;
  url: string | null;
  username: string | null;
  password_hint: string | null;
  category: string;
  notes: string | null;
  created_at: string;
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
  doc_type: string;
  status: string;
  amount: number | null;
  due_date: string | null;
  storage_path: string | null;
  issued_at: string | null;
  created_at: string;
};

export type DocumentWithClient = Document & {
  clients: Pick<Client, "name"> | null;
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
