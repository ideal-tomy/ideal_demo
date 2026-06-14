"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { generateDocumentFromTemplate } from "@/lib/documents/generate";
import { layoutKeyForDocType } from "@/lib/documents/types";
import type {
  ContractTemplatePayload,
  DocType,
  DocumentRecurrence,
  FinancialTemplatePayload,
} from "@/lib/documents/types";
import { createClient, getProfile } from "@/lib/supabase/server";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function optionalStr(formData: FormData, key: string): string | null {
  const value = str(formData, key);
  return value || null;
}

function optionalInt(formData: FormData, key: string): number | undefined {
  const value = str(formData, key);
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseFinancialPayload(formData: FormData): FinancialTemplatePayload {
  const description = str(formData, "lineDescription") || "サービス料金";
  const unitPrice = Number(formData.get("unitPrice") ?? 0);
  const quantity = Number(formData.get("quantity") ?? 1) || 1;
  const notesRaw = str(formData, "notes");

  return {
    subject: str(formData, "subject"),
    line_items: [
      {
        description,
        quantity,
        unit_price: unitPrice,
        tax_rate: Number(formData.get("taxRate") ?? 10) || 10,
      },
    ],
    notes: notesRaw
      ? notesRaw.split("\n").map((line) => line.trim()).filter(Boolean)
      : [],
    issue_day_of_month: optionalInt(formData, "issueDayOfMonth"),
    payment_due_day_of_month: optionalInt(formData, "paymentDueDayOfMonth"),
  };
}

function parseContractPayload(formData: FormData): ContractTemplatePayload {
  const clausesRaw = str(formData, "clauses");
  const clauses = clausesRaw
    ? clausesRaw.split("\n---\n").map((block) => {
        const [heading, ...bodyParts] = block.split("\n");
        return {
          heading: heading?.trim() ?? "条文",
          body: bodyParts.join("\n").trim(),
        };
      })
    : [{ heading: "第1条（目的）", body: "{{company_name}}は{{client_name}}に対し業務を提供する。" }];

  return {
    title: str(formData, "contractTitle") || "業務委託契約書",
    clauses,
    variables: {
      service_name: str(formData, "serviceName") || "Webサイト運用保守",
      monthly_fee: Number(formData.get("monthlyFee") ?? 0) || 0,
    },
    effective_date: optionalStr(formData, "effectiveDate") ?? undefined,
  };
}

function parseRecurrence(formData: FormData): DocumentRecurrence | null {
  if (formData.get("enableRecurrence") !== "on") return null;
  const issueDay = optionalInt(formData, "issueDayOfMonth");
  if (!issueDay) return null;
  return {
    frequency: "monthly",
    issue_day_of_month: issueDay,
    payment_due_day_of_month: optionalInt(formData, "paymentDueDayOfMonth"),
    timezone: "Asia/Tokyo",
  };
}

function parseEmailTemplate(formData: FormData) {
  const subject = str(formData, "emailSubject");
  const body = str(formData, "emailBody");
  if (!subject && !body) return null;
  return {
    subject: subject || "{{client_name}}様 {{period_label}}の請求書",
    body:
      body ||
      "{{client_name}} 御中\n\nお世話になっております。\n{{period_label}}の請求書を添付いたします。",
  };
}

export async function createDocumentTemplate(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const docType = str(formData, "docType") as DocType;
  const clientId = optionalStr(formData, "clientId");
  const default_payload =
    docType === "contract"
      ? parseContractPayload(formData)
      : parseFinancialPayload(formData);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("document_templates")
    .insert({
      organization_id: profile.organization_id,
      client_id: clientId,
      doc_type: docType,
      layout_key: layoutKeyForDocType(docType),
      name: str(formData, "name"),
      default_payload,
      email_template: parseEmailTemplate(formData),
      recurrence: parseRecurrence(formData),
      is_active: true,
    })
    .select("id")
    .single();

  if (error) throw error;
  revalidatePath("/documents/templates");
  redirect(`/documents/templates/${data.id}`);
}

export async function updateDocumentTemplate(templateId: string, formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const docType = str(formData, "docType") as DocType;
  const default_payload =
    docType === "contract"
      ? parseContractPayload(formData)
      : parseFinancialPayload(formData);

  const supabase = await createClient();
  const { error } = await supabase
    .from("document_templates")
    .update({
      client_id: optionalStr(formData, "clientId"),
      doc_type: docType,
      layout_key: layoutKeyForDocType(docType),
      name: str(formData, "name"),
      default_payload,
      email_template: parseEmailTemplate(formData),
      recurrence: parseRecurrence(formData),
      is_active: formData.get("isActive") !== "off",
      updated_at: new Date().toISOString(),
    })
    .eq("id", templateId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath("/documents/templates");
  revalidatePath(`/documents/templates/${templateId}`);
}

export async function deleteDocumentTemplate(templateId: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { error } = await supabase
    .from("document_templates")
    .delete()
    .eq("id", templateId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath("/documents/templates");
  redirect("/documents/templates");
}

export async function generateDraftFromTemplate(templateId: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { data: template, error: templateError } = await supabase
    .from("document_templates")
    .select("*")
    .eq("id", templateId)
    .eq("organization_id", profile.organization_id)
    .single();

  if (templateError || !template) throw new Error("Template not found.");

  if (!template.client_id) {
    throw new Error("テンプレにクライアントを設定してください。");
  }

  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select(
      "id, name, email, legal_name, billing_postal_code, billing_address, billing_recipient",
    )
    .eq("id", template.client_id)
    .eq("organization_id", profile.organization_id)
    .single();

  if (clientError || !client) throw new Error("Client not found.");

  const document = await generateDocumentFromTemplate({
    profile,
    template: template as Parameters<typeof generateDocumentFromTemplate>[0]["template"],
    client,
  });

  revalidatePath("/documents");
  revalidatePath("/dashboard");
  redirect(`/documents/${document.id}`);
}
