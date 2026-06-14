import { NextResponse } from "next/server";
import { generateAndStoreBriefing } from "@/lib/briefing/service";
import { createClient, getProfile } from "@/lib/supabase/server";

function isAuthorized(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${cronSecret}`;
}

export async function POST(request: Request) {
  const cronAuthorized = isAuthorized(request);
  const profile = cronAuthorized ? null : await getProfile();

  if (!cronAuthorized && !profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();

  if (cronAuthorized) {
    const admin = await import("@/lib/supabase/admin").then((m) =>
      m.createAdminClient(),
    );
    const { data: profiles } = await admin.from("profiles").select("*");
    const results = [];

    for (const p of profiles ?? []) {
      const { data: userData } = await admin.auth.admin.getUserById(p.id);
      const email = userData.user?.email;
      if (!email) continue;
      const briefing = await generateAndStoreBriefing({
        profile: p,
        userEmail: email,
      });
      results.push({ profileId: p.id, summary: briefing.summary });
    }

    return NextResponse.json({ results });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email || !profile) {
    return NextResponse.json({ error: "User email required." }, { status: 400 });
  }

  try {
    const briefing = await generateAndStoreBriefing({
      profile,
      userEmail: user.email,
    });
    return NextResponse.json(briefing);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Briefing generation failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
