"use server";

import { revalidatePath } from "next/cache";
import { createClient, getProfile } from "@/lib/supabase/server";

function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

function optionalStr(formData: FormData, key: string): string | null {
  const value = str(formData, key);
  return value || null;
}

export async function saveIssuerProfile(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const payload = {
    organization_id: profile.organization_id,
    company_name: str(formData, "companyName"),
    representative_name: optionalStr(formData, "representativeName"),
    postal_code: optionalStr(formData, "postalCode"),
    address: optionalStr(formData, "address"),
    invoice_reg_number: optionalStr(formData, "invoiceRegNumber"),
    bank_name: optionalStr(formData, "bankName"),
    bank_branch: optionalStr(formData, "bankBranch"),
    bank_account_type: optionalStr(formData, "bankAccountType"),
    bank_account_number: optionalStr(formData, "bankAccountNumber"),
    bank_account_holder: optionalStr(formData, "bankAccountHolder"),
  };

  const { data: existing } = await supabase
    .from("issuer_profiles")
    .select("id")
    .eq("organization_id", profile.organization_id)
    .maybeSingle();

  const { error } = existing
    ? await supabase
        .from("issuer_profiles")
        .update(payload)
        .eq("id", existing.id)
        .eq("organization_id", profile.organization_id)
    : await supabase.from("issuer_profiles").insert(payload);

  if (error) throw error;
  revalidatePath("/settings/issuer");
  revalidatePath("/documents");
}
