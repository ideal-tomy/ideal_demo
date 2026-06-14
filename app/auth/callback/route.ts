import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  ensureUserBootstrap,
  upsertGoogleIntegration,
} from "@/lib/auth/bootstrap";
import { GOOGLE_OAUTH_SCOPES } from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.session || !data.user) {
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
  }

  const profile = await ensureUserBootstrap({
    userId: data.user.id,
    displayName:
      (data.user.user_metadata?.full_name as string | undefined) ??
      (data.user.user_metadata?.name as string | undefined) ??
      null,
    email: data.user.email ?? null,
  });

  const refreshToken = data.session.provider_refresh_token;
  if (refreshToken) {
    await upsertGoogleIntegration({
      profileId: profile.id,
      providerRefreshToken: refreshToken,
      providerAccessToken: data.session.provider_token ?? null,
      scopes: GOOGLE_OAUTH_SCOPES.split(" "),
    });
  }

  return NextResponse.redirect(`${origin}/dashboard`);
}
