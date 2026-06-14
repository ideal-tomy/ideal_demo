"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  buildEmailContent,
  createSignedPdfUrl,
  generateDocumentFromTemplate,
  getDocumentPdfBuffer,
  regenerateDocumentPdf,
} from "@/lib/documents/generate";
import { calculateTax } from "@/lib/documents/tax";
import type { ContractTemplatePayload, DocumentPayload, FinancialTemplatePayload } from "@/lib/documents/types";
import { isFinancialPayload } from "@/lib/documents/types";
import { createDraftWithAttachment } from "@/lib/google/gmail";
import { getGoogleAccessTokenForProfile, getGoogleAuthClient } from "@/lib/google/token";
import { createInvoiceDocument } from "@/lib/draft/service";
import { createClient, getProfile } from "@/lib/supabase/server";

export async function createDocumentRecord(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { error } = await supabase.from("documents").insert({
    organization_id: profile.organization_id,
    client_id: String(formData.get("clientId") ?? "") || null,
    doc_type: String(formData.get("docType") ?? "invoice"),
    status: "draft",
    amount: Number(formData.get("amount") ?? 0),
    due_date: String(formData.get("dueDate") ?? "") || null,
    payload: {},
  });

  if (error) throw error;
  revalidatePath("/documents");
  revalidatePath("/dashboard");
}

export async function updateDocumentStatus(documentId: string, status: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const updates: Record<string, unknown> = { status };
  if (status === "sent") {
    updates.sent_at = new Date().toISOString();
  }

  const { error } = await supabase
    .from("documents")
    .update(updates)
    .eq("id", documentId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath("/documents");
  revalidatePath("/dashboard");
  revalidatePath(`/documents/${documentId}`);
}

export async function generateInvoiceDraft(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const clientId = String(formData.get("clientId") ?? "");
  const { data: client, error } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .eq("organization_id", profile.organization_id)
    .single();

  if (error || !client) throw new Error("Client not found.");

  await createInvoiceDocument({
    profile,
    client,
    amount: Number(formData.get("amount") ?? 0),
    notes: String(formData.get("notes") ?? ""),
  });

  revalidatePath("/documents");
  revalidatePath("/dashboard");
}

export async function updateDocumentPayload(documentId: string, formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { data: document, error } = await supabase
    .from("documents")
    .select("*, document_templates(*)")
    .eq("id", documentId)
    .eq("organization_id", profile.organization_id)
    .single();

  if (error || !document) throw new Error("Document not found.");

  const existingPayload = document.payload as DocumentPayload;
  let payload: DocumentPayload;

  if (document.doc_type === "contract") {
    const contract = existingPayload as ContractTemplatePayload & DocumentPayload;
    payload = {
      ...contract,
      title: String(formData.get("title") ?? contract.title),
      effective_date: String(formData.get("effectiveDate") ?? "") || contract.effective_date,
    };
  } else if (isFinancialPayload(existingPayload)) {
    payload = {
      ...existingPayload,
      subject: String(formData.get("subject") ?? existingPayload.subject),
      issue_date: String(formData.get("issueDate") ?? existingPayload.issue_date),
      payment_due_date:
        String(formData.get("paymentDueDate") ?? "") || existingPayload.payment_due_date,
      notes: String(formData.get("notes") ?? "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      tax: calculateTax(existingPayload.line_items),
    };
  } else {
    throw new Error("Unsupported document payload.");
  }

  const layoutKey =
    document.document_templates?.layout_key ??
    (document.doc_type === "contract" ? "contract_jp_v1" : "financial_jp_v1");

  await regenerateDocumentPdf({
    organizationId: profile.organization_id,
    documentId,
    docType: document.doc_type,
    layoutKey,
    payload,
  });

  revalidatePath("/documents");
  revalidatePath(`/documents/${documentId}`);
  revalidatePath("/dashboard");
}

export async function regenerateDocumentPdfAction(documentId: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { data: document, error } = await supabase
    .from("documents")
    .select("*, document_templates(*)")
    .eq("id", documentId)
    .eq("organization_id", profile.organization_id)
    .single();

  if (error || !document) throw new Error("Document not found.");

  const layoutKey =
    document.document_templates?.layout_key ??
    (document.doc_type === "contract" ? "contract_jp_v1" : "financial_jp_v1");

  await regenerateDocumentPdf({
    organizationId: profile.organization_id,
    documentId,
    docType: document.doc_type,
    layoutKey,
    payload: document.payload as DocumentPayload,
  });

  revalidatePath(`/documents/${documentId}`);
  revalidatePath("/documents");
}

export async function getDocumentDownloadUrl(documentId: string): Promise<string> {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { data: document, error } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("id", documentId)
    .eq("organization_id", profile.organization_id)
    .single();

  if (error || !document?.storage_path) {
    throw new Error("PDF がまだ生成されていません。");
  }

  return createSignedPdfUrl(profile.organization_id, document.storage_path);
}

async function resolveBillingEmail(
  supabase: Awaited<ReturnType<typeof createClient>>,
  organizationId: string,
  clientId: string | null,
  fallbackEmail: string | null,
): Promise<string> {
  if (!clientId) {
    if (!fallbackEmail) throw new Error("クライアントのメールアドレスがありません。");
    return fallbackEmail;
  }

  const { data: billingContact } = await supabase
    .from("client_contacts")
    .select("email")
    .eq("organization_id", organizationId)
    .eq("client_id", clientId)
    .eq("is_billing", true)
    .not("email", "is", null)
    .limit(1)
    .maybeSingle();

  const email = billingContact?.email ?? fallbackEmail;
  if (!email) throw new Error("請求先メールアドレスを設定してください。");
  return email;
}

export async function createGmailDraftForDocument(documentId: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { data: document, error } = await supabase
    .from("documents")
    .select("*, clients(*), document_templates(*)")
    .eq("id", documentId)
    .eq("organization_id", profile.organization_id)
    .single();

  if (error || !document) throw new Error("Document not found.");
  if (!document.storage_path) throw new Error("先に PDF を生成してください。");

  const client = document.clients;
  if (!client) throw new Error("Client not found.");

  const to = await resolveBillingEmail(
    supabase,
    profile.organization_id,
    document.client_id,
    client.email,
  );

  const { subject, body } = buildEmailContent(
    document.document_templates,
    client,
    document.doc_type,
    document.payload as DocumentPayload,
    document.period_label ?? "",
  );

  const pdfBuffer = await getDocumentPdfBuffer(
    profile.organization_id,
    document.storage_path,
  );

  const filename = `${document.document_number ?? document.id}.pdf`;
  const { refreshToken } = await getGoogleAccessTokenForProfile(profile.id);
  const auth = await getGoogleAuthClient(refreshToken);
  const draftId = await createDraftWithAttachment(auth, {
    to,
    subject,
    body,
    attachment: {
      filename,
      content: pdfBuffer,
      mimeType: "application/pdf",
    },
  });

  await supabase
    .from("documents")
    .update({ gmail_draft_id: draftId })
    .eq("id", documentId)
    .eq("organization_id", profile.organization_id);

  revalidatePath(`/documents/${documentId}`);
}

export { generateDocumentFromTemplate };
