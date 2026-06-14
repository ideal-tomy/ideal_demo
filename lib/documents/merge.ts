import {
  formatIssueMonth,
  formatPeriodLabel,
  resolveIssueDate,
  resolvePaymentDueDate,
} from "@/lib/documents/dates";
import { calculateTax } from "@/lib/documents/tax";
import type {
  ClientBillingInfo,
  ContractDocumentPayload,
  ContractTemplatePayload,
  DocumentPayload,
  DocumentTemplate,
  FinancialDocumentPayload,
  FinancialTemplatePayload,
  IssuerProfile,
} from "@/lib/documents/types";
import { resolveContractClauses } from "@/lib/documents/variables";

type MergeParams = {
  template: DocumentTemplate;
  client: ClientBillingInfo;
  issuer: IssuerProfile;
  documentNumber: string;
  referenceDate?: Date;
  payloadOverride?: Partial<FinancialTemplatePayload | ContractTemplatePayload>;
};

function clientRecipient(client: ClientBillingInfo): string {
  if (client.billing_recipient) return client.billing_recipient;
  const name = client.legal_name ?? client.name;
  return `${name} 御中`;
}

export function mergeFinancialDocument(params: MergeParams): FinancialDocumentPayload {
  const reference = params.referenceDate ?? new Date();
  const base = {
    ...(params.template.default_payload as FinancialTemplatePayload),
    ...(params.payloadOverride as FinancialTemplatePayload | undefined),
  };

  const issueDay =
    base.issue_day_of_month ?? params.template.recurrence?.issue_day_of_month;
  const dueDay =
    base.payment_due_day_of_month ??
    params.template.recurrence?.payment_due_day_of_month;

  const issue_date = base.issue_date ?? resolveIssueDate(issueDay, reference);
  const payment_due_date =
    base.payment_due_date ?? resolvePaymentDueDate(dueDay, reference);

  const line_items = base.line_items ?? [];
  const tax = calculateTax(line_items);

  return {
    subject: base.subject ?? "",
    line_items,
    notes: base.notes ?? [],
    issue_day_of_month: issueDay,
    payment_due_day_of_month: dueDay,
    issue_date,
    payment_due_date,
    document_number: params.documentNumber,
    client: {
      recipient: clientRecipient(params.client),
      address: params.client.billing_address ?? "",
      postal_code: params.client.billing_postal_code ?? "",
    },
    issuer: {
      company_name: params.issuer.company_name,
      representative_name: params.issuer.representative_name,
      postal_code: params.issuer.postal_code,
      address: params.issuer.address,
      invoice_reg_number: params.issuer.invoice_reg_number,
      bank_name: params.issuer.bank_name,
      bank_branch: params.issuer.bank_branch,
      bank_account_type: params.issuer.bank_account_type,
      bank_account_number: params.issuer.bank_account_number,
      bank_account_holder: params.issuer.bank_account_holder,
    },
    tax,
  };
}

export function mergeContractDocument(params: MergeParams): ContractDocumentPayload {
  const base = {
    ...(params.template.default_payload as ContractTemplatePayload),
    ...(params.payloadOverride as ContractTemplatePayload | undefined),
  };

  const variables = {
    ...base.variables,
    client_name: params.client.legal_name ?? params.client.name,
    company_name: params.issuer.company_name,
    document_number: params.documentNumber,
  };

  return {
    title: base.title ?? "契約書",
    clauses: base.clauses ?? [],
    variables,
    effective_date: base.effective_date,
    document_number: params.documentNumber,
    client: {
      name: params.client.legal_name ?? params.client.name,
      address: params.client.billing_address ?? "",
      postal_code: params.client.billing_postal_code ?? "",
    },
    issuer: {
      company_name: params.issuer.company_name,
      representative_name: params.issuer.representative_name,
      address: params.issuer.address,
      postal_code: params.issuer.postal_code,
    },
    resolved_clauses: resolveContractClauses(base.clauses ?? [], variables),
  };
}

export function mergeDocumentPayload(params: MergeParams): DocumentPayload {
  if (params.template.doc_type === "contract") {
    return mergeContractDocument(params);
  }
  return mergeFinancialDocument(params);
}

export function documentTitleFromPayload(
  docType: string,
  payload: DocumentPayload,
): string {
  if ("subject" in payload && payload.subject) return payload.subject;
  if ("title" in payload && payload.title) return payload.title;
  return docType;
}

export function emailVariablesFromDocument(
  client: ClientBillingInfo,
  docType: string,
  payload: DocumentPayload,
  periodLabel: string,
  reference = new Date(),
): Record<string, string> {
  const clientName = client.legal_name ?? client.name;
  const issueMonth = formatIssueMonth(reference);

  if ("subject" in payload) {
    return {
      client_name: clientName,
      doc_type: docType,
      subject: payload.subject,
      document_number: payload.document_number,
      total: String(payload.tax.total),
      issue_month: issueMonth,
      period_label: periodLabel,
      payment_due_date: payload.payment_due_date ?? "",
    };
  }

  return {
    client_name: clientName,
    doc_type: docType,
    title: payload.title,
    document_number: payload.document_number,
    issue_month: issueMonth,
    period_label: periodLabel,
  };
}

export function buildPeriodLabel(reference = new Date()): string {
  return formatPeriodLabel(reference);
}
