import { createAdminClient } from "@/lib/supabase/admin";
import { SAMPLE_CLIENT, sampleDomainExpiresAt } from "@/lib/clients/sample-data";

export async function seedSampleClientHub(organizationId: string) {
  const admin = createAdminClient();

  const { data: client, error: clientError } = await admin
    .from("clients")
    .insert({
      organization_id: organizationId,
      name: SAMPLE_CLIENT.name,
      email: SAMPLE_CLIENT.email,
      phone: SAMPLE_CLIENT.phone,
      primary_website: SAMPLE_CLIENT.primaryWebsite,
      notes: SAMPLE_CLIENT.notes,
      contract_status: "active",
    })
    .select("id")
    .single();

  if (clientError) throw clientError;

  const clientId = client.id;

  await admin.from("client_contacts").insert({
    organization_id: organizationId,
    client_id: clientId,
    name: SAMPLE_CLIENT.contact.name,
    role: SAMPLE_CLIENT.contact.role,
    email: SAMPLE_CLIENT.contact.email,
    phone: SAMPLE_CLIENT.contact.phone,
    line_id: SAMPLE_CLIENT.contact.lineId,
    is_primary: true,
    is_billing: true,
  });

  const { data: domain, error: domainError } = await admin
    .from("client_domains")
    .insert({
      organization_id: organizationId,
      client_id: clientId,
      hostname: SAMPLE_CLIENT.domain.hostname,
      environment: SAMPLE_CLIENT.domain.environment,
      registrar: SAMPLE_CLIENT.domain.registrar,
      expires_at: sampleDomainExpiresAt(),
      dns_managed_by: SAMPLE_CLIENT.domain.dnsManagedBy,
      status: "active",
    })
    .select("id")
    .single();

  if (domainError) throw domainError;

  for (const service of SAMPLE_CLIENT.services) {
    const { error: serviceError } = await admin.from("client_services").insert({
      organization_id: organizationId,
      client_id: clientId,
      label: service.label,
      provider: service.provider,
      service_type: service.serviceType,
      account_name: service.accountName,
      admin_url: service.adminUrl,
      login_url: service.loginUrl,
      url: service.loginUrl,
      category: service.serviceType === "login" ? "login" : "saas",
      related_domain_id: domain.id,
    });

    if (serviceError) throw serviceError;
  }

  const { error: taskError } = await admin.from("tasks").insert({
    organization_id: organizationId,
    client_id: clientId,
    title: SAMPLE_CLIENT.task.title,
    status: SAMPLE_CLIENT.task.status,
    priority: SAMPLE_CLIENT.task.priority,
    importance: SAMPLE_CLIENT.task.importance,
    source: "manual",
  });

  if (taskError) throw taskError;

  return clientId;
}

export async function ensureUserBootstrap(params: {
  userId: string;
  displayName: string | null;
  email: string | null;
}) {
  const admin = createAdminClient();

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id, organization_id")
    .eq("id", params.userId)
    .maybeSingle();

  if (existingProfile) {
    return existingProfile;
  }

  const orgName = params.displayName ?? params.email ?? "My Business";

  const { data: organization, error: orgError } = await admin
    .from("organizations")
    .insert({ name: orgName })
    .select("id")
    .single();

  if (orgError) throw orgError;

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .insert({
      id: params.userId,
      organization_id: organization.id,
      display_name: params.displayName,
      role: "owner",
    })
    .select("id, organization_id")
    .single();

  if (profileError) throw profileError;

  await seedSampleClientHub(organization.id);

  return profile;
}

export async function upsertGoogleIntegration(params: {
  profileId: string;
  providerRefreshToken: string;
  providerAccessToken: string | null;
  scopes: string[];
}) {
  const admin = createAdminClient();

  const { error } = await admin.from("google_integrations").upsert(
    {
      profile_id: params.profileId,
      provider_refresh_token: params.providerRefreshToken,
      provider_access_token: params.providerAccessToken,
      scopes: params.scopes,
      connected_at: new Date().toISOString(),
    },
    { onConflict: "profile_id" },
  );

  if (error) throw error;
}
