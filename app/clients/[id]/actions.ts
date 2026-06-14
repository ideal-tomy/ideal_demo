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

function optionalDate(formData: FormData, key: string): string | null {
  const value = str(formData, key);
  return value || null;
}

function optionalNumber(formData: FormData, key: string): number | null {
  const value = str(formData, key);
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

async function clearOtherPrimaryContacts(
  supabase: Awaited<ReturnType<typeof createClient>>,
  organizationId: string,
  clientId: string,
  exceptId?: string,
) {
  let query = supabase
    .from("client_contacts")
    .update({ is_primary: false })
    .eq("organization_id", organizationId)
    .eq("client_id", clientId);

  if (exceptId) {
    query = query.neq("id", exceptId);
  }

  await query;
}

export async function createClientContact(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const clientId = str(formData, "clientId");
  const isPrimary = formData.get("isPrimary") === "on";
  const supabase = await createClient();

  if (isPrimary) {
    await clearOtherPrimaryContacts(
      supabase,
      profile.organization_id,
      clientId,
    );
  }

  const { error } = await supabase.from("client_contacts").insert({
    organization_id: profile.organization_id,
    client_id: clientId,
    name: str(formData, "name"),
    role: optionalStr(formData, "role"),
    email: optionalStr(formData, "email"),
    phone: optionalStr(formData, "phone"),
    line_id: optionalStr(formData, "lineId"),
    is_primary: isPrimary,
    is_billing: formData.get("isBilling") === "on",
    notes: optionalStr(formData, "notes"),
  });

  if (error) throw error;
  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/clients");
}

export async function deleteClientContact(contactId: string, clientId: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { error } = await supabase
    .from("client_contacts")
    .delete()
    .eq("id", contactId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/clients");
}

export async function createClientDomain(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const clientId = str(formData, "clientId");
  const supabase = await createClient();

  const { error } = await supabase.from("client_domains").insert({
    organization_id: profile.organization_id,
    client_id: clientId,
    hostname: str(formData, "hostname"),
    environment: str(formData, "environment") || "production",
    registrar: optionalStr(formData, "registrar"),
    expires_at: optionalDate(formData, "expiresAt"),
    ssl_expires_at: optionalDate(formData, "sslExpiresAt"),
    dns_managed_by: optionalStr(formData, "dnsManagedBy"),
    status: str(formData, "status") || "active",
    notes: optionalStr(formData, "notes"),
  });

  if (error) throw error;
  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/clients");
}

export async function deleteClientDomain(domainId: string, clientId: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { error } = await supabase
    .from("client_domains")
    .delete()
    .eq("id", domainId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/clients");
}

export async function createClientService(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const clientId = str(formData, "clientId");
  const loginUrl = optionalStr(formData, "loginUrl");
  const provider = str(formData, "provider") || "other";
  const serviceType = str(formData, "serviceType") || "other";
  const relatedDomainId = optionalStr(formData, "relatedDomainId");
  const supabase = await createClient();

  const { error } = await supabase.from("client_services").insert({
    organization_id: profile.organization_id,
    client_id: clientId,
    label: str(formData, "label"),
    url: loginUrl,
    login_url: loginUrl,
    username: optionalStr(formData, "username"),
    password_hint: optionalStr(formData, "passwordHint"),
    category: serviceType === "login" ? "login" : serviceType === "saas" ? "saas" : "other",
    provider,
    service_type: serviceType,
    account_name: optionalStr(formData, "accountName"),
    admin_url: optionalStr(formData, "adminUrl"),
    related_domain_id: relatedDomainId,
    plan: optionalStr(formData, "plan"),
    monthly_cost: optionalNumber(formData, "monthlyCost"),
    renews_at: optionalDate(formData, "renewsAt"),
    notes: optionalStr(formData, "notes"),
  });

  if (error) throw error;
  revalidatePath(`/clients/${clientId}`);
}

export async function deleteClientService(serviceId: string, clientId: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { error } = await supabase
    .from("client_services")
    .delete()
    .eq("id", serviceId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath(`/clients/${clientId}`);
}

export async function updateClientProfile(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const clientId = str(formData, "clientId");
  const supabase = await createClient();

  const { error } = await supabase
    .from("clients")
    .update({
      email: optionalStr(formData, "email"),
      primary_website: optionalStr(formData, "primaryWebsite"),
      notes: optionalStr(formData, "notes"),
      billing_notes: optionalStr(formData, "billingNotes"),
      billing_recipient: optionalStr(formData, "billingRecipient"),
      billing_postal_code: optionalStr(formData, "billingPostalCode"),
      billing_address: optionalStr(formData, "billingAddress"),
    })
    .eq("id", clientId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath(`/clients/${clientId}`);
  revalidatePath("/clients");
  revalidatePath("/dashboard");
}
