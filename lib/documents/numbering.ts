import { createAdminClient } from "@/lib/supabase/admin";
import type { DocType } from "@/lib/documents/types";

const DEFAULT_PREFIX: Record<string, string> = {
  invoice: "INV",
  quote: "EST",
  contract: "CON",
};

export function formatDocumentNumber(
  prefix: string,
  value: number,
  padding: number,
  suffix?: string | null,
): string {
  return `${prefix}-${String(value).padStart(padding, "0")}${suffix ?? ""}`;
}

export async function allocateDocumentNumber(
  organizationId: string,
  docType: DocType,
): Promise<string> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("next_document_number", {
    p_org_id: organizationId,
    p_doc_type: docType,
  });

  if (!error && typeof data === "string") {
    return data;
  }

  const prefix = DEFAULT_PREFIX[docType] ?? "DOC";
  const { data: existing } = await admin
    .from("document_number_sequences")
    .select("*")
    .eq("organization_id", organizationId)
    .eq("doc_type", docType)
    .eq("prefix", prefix)
    .maybeSingle();

  const nextValue = (existing?.last_value ?? 0) + 1;
  const padding = existing?.padding ?? 10;
  const suffix = existing?.suffix ?? null;

  if (existing) {
    await admin
      .from("document_number_sequences")
      .update({ last_value: nextValue })
      .eq("id", existing.id);
  } else {
    await admin.from("document_number_sequences").insert({
      organization_id: organizationId,
      doc_type: docType,
      prefix,
      padding: 10,
      last_value: nextValue,
    });
  }

  return formatDocumentNumber(prefix, nextValue, padding, suffix);
}
