"use server";

import { revalidatePath } from "next/cache";
import { createClient, getProfile } from "@/lib/supabase/server";

export async function createClientRecord(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { error } = await supabase.from("clients").insert({
    organization_id: profile.organization_id,
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim() || null,
    phone: String(formData.get("phone") ?? "").trim() || null,
    contract_status: "active",
  });

  if (error) throw error;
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
