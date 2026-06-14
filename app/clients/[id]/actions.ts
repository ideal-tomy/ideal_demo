"use server";

import { revalidatePath } from "next/cache";
import { createClient, getProfile } from "@/lib/supabase/server";

export async function createClientAsset(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const clientId = String(formData.get("clientId") ?? "");
  const supabase = await createClient();

  const { error } = await supabase.from("client_assets").insert({
    organization_id: profile.organization_id,
    client_id: clientId,
    label: String(formData.get("label") ?? "").trim(),
    url: String(formData.get("url") ?? "").trim() || null,
    username: String(formData.get("username") ?? "").trim() || null,
    password_hint: String(formData.get("passwordHint") ?? "").trim() || null,
    category: String(formData.get("category") ?? "login"),
    notes: String(formData.get("notes") ?? "").trim() || null,
  });

  if (error) throw error;
  revalidatePath(`/clients/${clientId}`);
}

export async function deleteClientAsset(assetId: string, clientId: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { error } = await supabase
    .from("client_assets")
    .delete()
    .eq("id", assetId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath(`/clients/${clientId}`);
}
