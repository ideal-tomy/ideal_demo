"use server";

import { revalidatePath } from "next/cache";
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
  });

  if (error) throw error;
  revalidatePath("/documents");
  revalidatePath("/dashboard");
}

export async function updateDocumentStatus(documentId: string, status: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { error } = await supabase
    .from("documents")
    .update({ status })
    .eq("id", documentId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath("/documents");
  revalidatePath("/dashboard");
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
