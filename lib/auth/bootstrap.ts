import { createAdminClient } from "@/lib/supabase/admin";

const SAMPLE_CLIENTS = [
  { name: "西川工業", email: "contact@nishikawa.example" },
  { name: "田中デザイン", email: "hello@tanaka-design.example" },
  { name: "山田商事", email: "info@yamada.example" },
];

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

  const { error: clientsError } = await admin.from("clients").insert(
    SAMPLE_CLIENTS.map((client) => ({
      organization_id: organization.id,
      name: client.name,
      email: client.email,
    })),
  );

  if (clientsError) throw clientsError;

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
