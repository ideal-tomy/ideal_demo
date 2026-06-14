import { NextResponse } from "next/server";
import { runGoogleSync } from "@/lib/google/sync";
import { createClient, getProfile } from "@/lib/supabase/server";

export async function POST() {
  const profile = await getProfile();
  if (!profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return NextResponse.json({ error: "User email required." }, { status: 400 });
  }

  try {
    const result = await runGoogleSync({
      profileId: profile.id,
      organizationId: profile.organization_id,
      userEmail: user.email,
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Google sync failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
