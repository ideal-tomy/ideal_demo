"use client";

import { createClient } from "@/lib/supabase/client";
import { GOOGLE_OAUTH_SCOPES } from "@/lib/types";

export function LoginForm() {
  async function handleLogin() {
    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback`;

    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        scopes: GOOGLE_OAUTH_SCOPES,
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
        redirectTo,
      },
    });
  }

  return (
    <button
      type="button"
      onClick={handleLogin}
      className="w-full rounded-xl bg-zinc-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-zinc-800"
    >
      Google でログイン
    </button>
  );
}
