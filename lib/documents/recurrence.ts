import { formatPeriodLabel } from "@/lib/documents/dates";
import { generateDocumentFromTemplate } from "@/lib/documents/generate";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DocumentTemplate } from "@/lib/documents/types";
import type { Profile } from "@/lib/types";

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export async function runRecurringDocumentDrafts(params: {
  profile?: Profile;
  organizationId?: string;
  referenceDate?: Date;
}) {
  const admin = createAdminClient();
  const reference = params.referenceDate ?? new Date();
  const periodLabel = formatPeriodLabel(reference);
  const periodKey = monthKey(reference);

  let templatesQuery = admin
    .from("document_templates")
    .select("*")
    .eq("is_active", true)
    .not("recurrence", "is", null);

  if (params.organizationId) {
    templatesQuery = templatesQuery.eq("organization_id", params.organizationId);
  }

  const { data: templates, error } = await templatesQuery;
  if (error) throw error;

  const results: Array<{ templateId: string; documentId?: string; skipped?: boolean; error?: string }> =
    [];

  for (const row of templates ?? []) {
    const template = row as DocumentTemplate;
    const recurrence = template.recurrence;
    if (!recurrence || recurrence.frequency !== "monthly") continue;
    if (!template.client_id) {
      results.push({ templateId: template.id, error: "client_id required" });
      continue;
    }

    const issueDay = recurrence.issue_day_of_month;
    if (reference.getDate() < issueDay) {
      results.push({ templateId: template.id, skipped: true });
      continue;
    }

    const { data: existing } = await admin
      .from("documents")
      .select("id")
      .eq("organization_id", template.organization_id)
      .eq("template_id", template.id)
      .eq("period_label", periodLabel)
      .maybeSingle();

    if (existing) {
      results.push({ templateId: template.id, skipped: true, documentId: existing.id });
      continue;
    }

    const { data: client } = await admin
      .from("clients")
      .select("id, name, email, legal_name, billing_postal_code, billing_address, billing_recipient")
      .eq("id", template.client_id)
      .single();

    if (!client) {
      results.push({ templateId: template.id, error: "client not found" });
      continue;
    }

    const { data: ownerProfile } = await admin
      .from("profiles")
      .select("*")
      .eq("organization_id", template.organization_id)
      .eq("role", "owner")
      .limit(1)
      .maybeSingle();

    const profile = params.profile ?? ownerProfile;
    if (!profile) {
      results.push({ templateId: template.id, error: "profile not found" });
      continue;
    }

    try {
      const document = await generateDocumentFromTemplate({
        profile,
        template,
        client,
        referenceDate: reference,
      });
      results.push({ templateId: template.id, documentId: document.id });
    } catch (e) {
      results.push({
        templateId: template.id,
        error: e instanceof Error ? e.message : "generation failed",
      });
    }
  }

  return { periodKey, periodLabel, results };
}
