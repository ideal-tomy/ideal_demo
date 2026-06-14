import { createAdminClient } from "@/lib/supabase/admin";
import { generateBriefing, todayIsoDate } from "@/lib/ai/briefing";
import {
  buildClientStripItems,
  buildMoneyAlertData,
} from "@/lib/dashboard/data";
import { runGoogleSync } from "@/lib/google/sync";
import { sendLinePush } from "@/lib/line/notify";
import type { CalendarEventSummary, Profile } from "@/lib/types";

export async function generateAndStoreBriefing(params: {
  profile: Profile;
  userEmail: string;
}) {
  const admin = createAdminClient();

  let syncResult;
  try {
    syncResult = await runGoogleSync({
      profileId: params.profile.id,
      organizationId: params.profile.organization_id,
      userEmail: params.userEmail,
    });
  } catch {
    syncResult = null;
  }

  const [{ data: tasks }, { data: documents }, { data: clients }] =
    await Promise.all([
      admin
        .from("tasks")
        .select("*")
        .eq("organization_id", params.profile.organization_id),
      admin
        .from("documents")
        .select("*, clients(name)")
        .eq("organization_id", params.profile.organization_id),
      admin
        .from("clients")
        .select("id, name, last_contact_at")
        .eq("organization_id", params.profile.organization_id),
    ]);

  const calendarEvents =
    (syncResult?.calendarEvents as CalendarEventSummary[] | undefined) ??
    [];
  const unrepliedCount = syncResult?.unrepliedCount ?? 0;

  const moneyAlert = buildMoneyAlertData(documents ?? [], unrepliedCount);
  const briefing = await generateBriefing({
    calendarEvents,
    tasks: tasks ?? [],
    moneyAlert,
    unrepliedCount,
  });

  const briefingDate = todayIsoDate();

  await admin.from("ai_briefings").upsert(
    {
      organization_id: params.profile.organization_id,
      profile_id: params.profile.id,
      briefing_date: briefingDate,
      summary: briefing.summary,
      payload: {
        ...briefing.payload,
        clientStrip: buildClientStripItems(
          clients ?? [],
          tasks ?? [],
          documents ?? [],
        ),
      },
    },
    { onConflict: "profile_id,briefing_date" },
  );

  if (params.profile.line_user_id) {
    await sendLinePush({
      lineUserId: params.profile.line_user_id,
      message: briefing.summary,
    });
  }

  return briefing;
}
