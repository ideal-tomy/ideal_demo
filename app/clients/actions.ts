"use server";

import { revalidatePath } from "next/cache";
import { createClient, getProfile } from "@/lib/supabase/server";

export async function createClientRecord(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const primaryWebsite =
    String(formData.get("primaryWebsite") ?? "").trim() || null;

  const { data: inserted, error } = await supabase
    .from("clients")
    .insert({
      organization_id: profile.organization_id,
      name,
      email,
      phone,
      primary_website: primaryWebsite,
      contract_status: "active",
    })
    .select("id")
    .single();

  if (error) throw error;

  if (inserted && (email || phone)) {
    await supabase.from("client_contacts").insert({
      organization_id: profile.organization_id,
      client_id: inserted.id,
      name,
      email,
      phone,
      is_primary: true,
      is_billing: true,
    });
  }
  revalidatePath("/clients");
  revalidatePath("/dashboard");
}

export async function deleteClientRecord(clientId: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { error } = await supabase
    .from("clients")
    .delete()
    .eq("id", clientId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath("/clients");
  revalidatePath("/dashboard");
}
