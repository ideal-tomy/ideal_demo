import { NextResponse } from "next/server";
import { runRecurringDocumentDrafts } from "@/lib/documents/recurrence";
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

  try {
    if (cronAuthorized) {
      const result = await runRecurringDocumentDrafts({});
      return NextResponse.json(result);
    }

    const result = await runRecurringDocumentDrafts({
      profile: profile!,
      organizationId: profile!.organization_id,
    });
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Recurrence run failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
