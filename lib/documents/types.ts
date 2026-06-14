export type DocType = "invoice" | "quote" | "contract" | "received";

export type LayoutKey = "financial_jp_v1" | "contract_jp_v1";

export type LineItem = {
  description: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
};

export type FinancialTemplatePayload = {
  subject: string;
  line_items: LineItem[];
  notes: string[];
  issue_day_of_month?: number;
  payment_due_day_of_month?: number;
  issue_date?: string;
  payment_due_date?: string;
};

export type ContractClause = {
  heading: string;
  body: string;
};

export type ContractTemplatePayload = {
  title: string;
  clauses: ContractClause[];
  variables: Record<string, string | number>;
  effective_date?: string;
};

export type EmailTemplate = {
  subject: string;
  body: string;
};

export type DocumentRecurrence = {
  frequency: "monthly";
  issue_day_of_month: number;
  payment_due_day_of_month?: number;
  timezone?: string;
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
  doc_type: DocType;
  layout_key: LayoutKey;
  name: string;
  default_payload: FinancialTemplatePayload | ContractTemplatePayload;
  email_template: EmailTemplate | null;
  recurrence: DocumentRecurrence | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ClientBillingInfo = {
  id: string;
  name: string;
  email: string | null;
  legal_name: string | null;
  billing_postal_code: string | null;
  billing_address: string | null;
  billing_recipient: string | null;
};

export type TaxSummary = {
  subtotal: number;
  taxTotal: number;
  total: number;
  taxBreakdown: Array<{ rate: number; taxable: number; tax: number }>;
};

export type FinancialDocumentPayload = FinancialTemplatePayload & {
  document_number: string;
  issue_date: string;
  payment_due_date?: string;
  client: {
    recipient: string;
    address: string;
    postal_code: string;
  };
  issuer: {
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
  };
  tax: TaxSummary;
};

export type ContractDocumentPayload = ContractTemplatePayload & {
  document_number: string;
  client: {
    name: string;
    address: string;
    postal_code: string;
  };
  issuer: {
    company_name: string;
    representative_name: string | null;
    address: string | null;
    postal_code: string | null;
  };
  resolved_clauses: ContractClause[];
};

export type DocumentPayload = FinancialDocumentPayload | ContractDocumentPayload;

export function isFinancialPayload(
  payload: DocumentPayload,
): payload is FinancialDocumentPayload {
  return "line_items" in payload && Array.isArray(payload.line_items);
}

export function layoutKeyForDocType(docType: DocType): LayoutKey {
  if (docType === "contract") return "contract_jp_v1";
  return "financial_jp_v1";
}

export const DOC_TYPE_LABELS: Record<string, string> = {
  invoice: "請求書",
  quote: "見積書",
  contract: "契約書",
  received: "受取請求書",
};
