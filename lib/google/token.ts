import { google } from "googleapis";
import { createAdminClient } from "@/lib/supabase/admin";

export async function getGoogleAccessToken(refreshToken: string) {
  const oauth2 = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );
  oauth2.setCredentials({ refresh_token: refreshToken });
  const { credentials } = await oauth2.refreshAccessToken();
  if (!credentials.access_token) {
    throw new Error("Failed to refresh Google access token.");
  }
  return credentials.access_token;
}

export async function getGoogleAuthClient(refreshToken: string) {
  const oauth2 = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );
  oauth2.setCredentials({ refresh_token: refreshToken });
  return oauth2;
}

export async function getGoogleAccessTokenForProfile(profileId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("google_integrations")
    .select("provider_refresh_token, token_expires_at")
    .eq("profile_id", profileId)
    .single();

  if (error || !data?.provider_refresh_token) {
    throw new Error("Google integration not found.");
  }

  const expiresAt = data.token_expires_at
    ? new Date(data.token_expires_at).getTime()
    : 0;
  const bufferMs = 5 * 60 * 1000;

  if (expiresAt - Date.now() > bufferMs) {
    const { data: cached } = await admin
      .from("google_integrations")
      .select("provider_access_token")
      .eq("profile_id", profileId)
      .single();
    if (cached?.provider_access_token) {
      return {
        accessToken: cached.provider_access_token,
        refreshToken: data.provider_refresh_token,
      };
    }
  }

  const accessToken = await getGoogleAccessToken(data.provider_refresh_token);

  await admin
    .from("google_integrations")
    .update({
      provider_access_token: accessToken,
      token_expires_at: new Date(Date.now() + 55 * 60 * 1000).toISOString(),
    })
    .eq("profile_id", profileId);

  return {
    accessToken,
    refreshToken: data.provider_refresh_token,
  };
}
