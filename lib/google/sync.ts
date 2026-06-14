import { getGoogleAuthClient, getGoogleAccessTokenForProfile } from "@/lib/google/token";
import { fetchUpcomingEvents, type CalendarEventSummary } from "@/lib/google/calendar";
import {
  fetchUnrepliedThreads,
  updateClientLastContact,
  type UnrepliedThread,
} from "@/lib/google/gmail";
import { importGoogleTasks } from "@/lib/google/tasks";
import { createAdminClient } from "@/lib/supabase/admin";

export type SyncResult = {
  unrepliedCount: number;
  unrepliedThreads: UnrepliedThread[];
  calendarEvents: CalendarEventSummary[];
  tasksImported: number;
  syncedAt: string;
  errors: string[];
};

async function safeSyncPart<T>(
  label: string,
  fn: () => Promise<T>,
  fallback: T,
): Promise<{ value: T; error?: string }> {
  try {
    return { value: await fn() };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : `${label} sync failed.`;
    console.error(`[google-sync] ${label}:`, message);
    return { value: fallback, error: message };
  }
}

export async function runGoogleSync(params: {
  profileId: string;
  organizationId: string;
  userEmail: string;
}): Promise<SyncResult> {
  const { refreshToken } = await getGoogleAccessTokenForProfile(params.profileId);
  const auth = await getGoogleAuthClient(refreshToken);
  const errors: string[] = [];

  const admin = createAdminClient();
  const { data: clients } = await admin
    .from("clients")
    .select("id, email")
    .eq("organization_id", params.organizationId);

  const clientEmailMap = new Map<string, string>();
  for (const client of clients ?? []) {
    if (client.email) {
      clientEmailMap.set(client.email.toLowerCase(), client.id);
    }
  }

  const [calendarResult, gmailResult, tasksResult] = await Promise.all([
    safeSyncPart("calendar", () => fetchUpcomingEvents(auth, 3), []),
    safeSyncPart(
      "gmail",
      () =>
        fetchUnrepliedThreads(auth, params.userEmail, clientEmailMap),
      [],
    ),
    safeSyncPart(
      "tasks",
      () => importGoogleTasks(auth, params.organizationId),
      0,
    ),
  ]);

  if (calendarResult.error) errors.push(calendarResult.error);
  if (gmailResult.error) errors.push(gmailResult.error);
  if (tasksResult.error) errors.push(tasksResult.error);

  const calendarEvents = calendarResult.value;
  const unrepliedThreads = gmailResult.value;
  const tasksImported = tasksResult.value;

  if (unrepliedThreads.length > 0) {
    try {
      await updateClientLastContact(params.organizationId, unrepliedThreads);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Client contact update failed.";
      errors.push(message);
      console.error("[google-sync] contacts:", message);
    }
  }

  const syncedAt = new Date().toISOString();

  try {
    await admin.from("google_sync_state").upsert(
      {
        profile_id: params.profileId,
        organization_id: params.organizationId,
        unreplied_count: unrepliedThreads.length,
        unreplied_threads: unrepliedThreads,
        calendar_events: calendarEvents,
        tasks_imported: tasksImported,
        synced_at: syncedAt,
      },
      { onConflict: "profile_id" },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save sync state.";
    errors.push(message);
    console.error("[google-sync] state:", message);
  }

  for (const thread of unrepliedThreads.slice(0, 10)) {
    if (!thread.clientId) continue;

    const externalRef = `gmail:${thread.threadId}`;
    const { data: existing } = await admin
      .from("tasks")
      .select("id")
      .eq("organization_id", params.organizationId)
      .eq("external_ref", externalRef)
      .maybeSingle();

    if (existing) continue;

    await admin.from("tasks").insert({
      organization_id: params.organizationId,
      client_id: thread.clientId,
      title: `返信: ${thread.subject}`,
      description: thread.snippet,
      status: "inbox",
      source: "gmail",
      external_ref: externalRef,
      priority: 1,
      importance: 2,
    });
  }

  return {
    unrepliedCount: unrepliedThreads.length,
    unrepliedThreads,
    calendarEvents,
    tasksImported,
    syncedAt,
    errors,
  };
}

const STALE_MS = 15 * 60 * 1000;

export async function syncIfStale(params: {
  profileId: string;
  organizationId: string;
  userEmail: string;
}): Promise<SyncResult | null> {
  try {
    const admin = createAdminClient();
    const { data: state } = await admin
      .from("google_sync_state")
      .select("synced_at")
      .eq("profile_id", params.profileId)
      .maybeSingle();

    if (state?.synced_at) {
      const age = Date.now() - new Date(state.synced_at).getTime();
      if (age < STALE_MS) return null;
    }

    return await runGoogleSync(params);
  } catch (error) {
    console.error(
      "[google-sync] syncIfStale:",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}

export async function getSyncState(profileId: string) {
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("google_sync_state")
      .select("*")
      .eq("profile_id", profileId)
      .maybeSingle();
    return data;
  } catch {
    return null;
  }
}
