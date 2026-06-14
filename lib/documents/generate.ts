import { createAdminClient } from "@/lib/supabase/admin";
import {
  buildPeriodLabel,
  documentTitleFromPayload,
  emailVariablesFromDocument,
  mergeDocumentPayload,
} from "@/lib/documents/merge";
import { allocateDocumentNumber } from "@/lib/documents/numbering";
import { renderDocumentPdf } from "@/lib/documents/pdf/render";
import { calculateTax } from "@/lib/documents/tax";
import type {
  ClientBillingInfo,
  ContractTemplatePayload,
  DocType,
  DocumentPayload,
  DocumentTemplate,
  FinancialTemplatePayload,
  IssuerProfile,
} from "@/lib/documents/types";
import { isFinancialPayload } from "@/lib/documents/types";
import { interpolateTemplate } from "@/lib/documents/variables";
import type { Profile } from "@/lib/types";

export async function getIssuerProfile(
  organizationId: string,
): Promise<IssuerProfile | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("issuer_profiles")
    .select("*")
    .eq("organization_id", organizationId)
    .maybeSingle();
  return data as IssuerProfile | null;
}

export async function requireIssuerProfile(
  organizationId: string,
): Promise<IssuerProfile> {
  const issuer = await getIssuerProfile(organizationId);
  if (!issuer) {
    throw new Error("発行者プロフィールを設定してください。");
  }
  return issuer;
}

async function uploadPdf(
  organizationId: string,
  pdfBytes: Buffer,
): Promise<string> {
  const admin = createAdminClient();
  const storagePath = `${organizationId}/${crypto.randomUUID()}.pdf`;
  const { error } = await admin.storage.from("documents").upload(storagePath, pdfBytes, {
    contentType: "application/pdf",
    upsert: false,
  });
  if (error) throw error;
  return storagePath;
}

export async function generateDocumentFromTemplate(params: {
  profile: Profile;
  template: DocumentTemplate;
  client: ClientBillingInfo;
  referenceDate?: Date;
  payloadOverride?: Partial<FinancialTemplatePayload | ContractTemplatePayload>;
}) {
  const issuer = await requireIssuerProfile(params.profile.organization_id);
  const documentNumber = await allocateDocumentNumber(
    params.profile.organization_id,
    params.template.doc_type as DocType,
  );
  const reference = params.referenceDate ?? new Date();
  const payload = mergeDocumentPayload({
    template: params.template,
    client: params.client,
    issuer,
    documentNumber,
    referenceDate: reference,
    payloadOverride: params.payloadOverride,
  });

  const periodLabel = buildPeriodLabel(reference);
  const title = documentTitleFromPayload(params.template.doc_type, payload);
  const amount = isFinancialPayload(payload) ? payload.tax.total : null;
  const dueDate = isFinancialPayload(payload) ? payload.payment_due_date ?? null : null;
  const issuedAt = isFinancialPayload(payload) ? payload.issue_date : null;

  const pdfBytes = await renderDocumentPdf(
    params.template.layout_key,
    params.template.doc_type,
    payload,
  );
  const storagePath = await uploadPdf(params.profile.organization_id, pdfBytes);

  const admin = createAdminClient();
  const { data: document, error } = await admin
    .from("documents")
    .insert({
      organization_id: params.profile.organization_id,
      client_id: params.client.id,
      template_id: params.template.id,
      doc_type: params.template.doc_type,
      status: "draft",
      document_number: documentNumber,
      title,
      payload,
      period_label: periodLabel,
      amount,
      due_date: dueDate,
      issued_at: issuedAt,
      storage_path: storagePath,
    })
    .select("*")
    .single();

  if (error) throw error;
  return document;
}

export async function regenerateDocumentPdf(params: {
  organizationId: string;
  documentId: string;
  docType: string;
  layoutKey: string;
  payload: DocumentPayload;
}) {
  let payload = params.payload;
  if (isFinancialPayload(payload)) {
    payload = {
      ...payload,
      tax: calculateTax(payload.line_items),
    };
  }

  const pdfBytes = await renderDocumentPdf(
    params.layoutKey as DocumentTemplate["layout_key"],
    params.docType,
    payload,
  );

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("documents")
    .select("storage_path")
    .eq("id", params.documentId)
    .eq("organization_id", params.organizationId)
    .single();

  const storagePath =
    existing?.storage_path ?? `${params.organizationId}/${crypto.randomUUID()}.pdf`;

  const { error: uploadError } = await admin.storage
    .from("documents")
    .upload(storagePath, pdfBytes, {
      contentType: "application/pdf",
      upsert: true,
    });
  if (uploadError) throw uploadError;

  const amount = isFinancialPayload(payload) ? payload.tax.total : null;
  const dueDate = isFinancialPayload(payload)
    ? payload.payment_due_date ?? null
    : null;
  const issuedAt = isFinancialPayload(payload) ? payload.issue_date : null;
  const title = documentTitleFromPayload(params.docType, payload);

  const { data: document, error } = await admin
    .from("documents")
    .update({
      payload,
      storage_path: storagePath,
      amount,
      due_date: dueDate,
      issued_at: issuedAt,
      title,
    })
    .eq("id", params.documentId)
    .eq("organization_id", params.organizationId)
    .select("*")
    .single();

  if (error) throw error;
  return document;
}

export function buildEmailContent(
  template: DocumentTemplate | null,
  client: ClientBillingInfo,
  docType: string,
  payload: DocumentPayload,
  periodLabel: string,
  reference = new Date(),
): { subject: string; body: string } {
  const vars = emailVariablesFromDocument(
    client,
    docType,
    payload,
    periodLabel,
    reference,
  );

  const defaultSubject = isFinancialPayload(payload)
    ? `${vars.client_name}様 ${DOC_TYPE_LABELS[docType] ?? docType}（${vars.period_label}）`
    : `${vars.client_name}様 ${payload.title}`;

  const defaultBody = isFinancialPayload(payload)
    ? `${vars.client_name} 御中\n\nお世話になっております。\n${vars.period_label}の${DOC_TYPE_LABELS[docType] ?? docType}を添付いたします。\nご確認のほどよろしくお願いいたします。`
    : `${vars.client_name} 御中\n\nお世話になっております。\n${payload.title}を添付いたします。\nご確認のほどよろしくお願いいたします。`;

  const emailTemplate = template?.email_template;
  return {
    subject: interpolateTemplate(emailTemplate?.subject ?? defaultSubject, vars),
    body: interpolateTemplate(emailTemplate?.body ?? defaultBody, vars),
  };
}

const DOC_TYPE_LABELS: Record<string, string> = {
  invoice: "請求書",
  quote: "見積書",
  contract: "契約書",
};

export async function getDocumentPdfBuffer(
  organizationId: string,
  storagePath: string,
): Promise<Buffer> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from("documents").download(storagePath);
  if (error || !data) throw new Error("PDF not found.");
  return Buffer.from(await data.arrayBuffer());
}

export async function createSignedPdfUrl(
  organizationId: string,
  storagePath: string,
  expiresIn = 3600,
): Promise<string> {
  const admin = createAdminClient();
  if (!storagePath.startsWith(`${organizationId}/`)) {
    throw new Error("Invalid storage path.");
  }
  const { data, error } = await admin.storage
    .from("documents")
    .createSignedUrl(storagePath, expiresIn);
  if (error || !data?.signedUrl) throw error ?? new Error("Signed URL failed.");
  return data.signedUrl;
}
