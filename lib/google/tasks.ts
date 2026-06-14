import { google } from "googleapis";
import { createAdminClient } from "@/lib/supabase/admin";

type GoogleAuthClient = NonNullable<Parameters<typeof google.tasks>[0]["auth"]>;

export type ImportedGoogleTask = {
  externalRef: string;
  title: string;
  dueDate: string | null;
  status: string;
};

export async function importGoogleTasks(
  auth: GoogleAuthClient,
  organizationId: string,
): Promise<number> {
  const tasksApi = google.tasks({ version: "v1", auth });
  const admin = createAdminClient();

  const { data: taskLists } = await tasksApi.tasklists.list({ maxResults: 10 });
  const lists = taskLists.items ?? [];
  let imported = 0;

  for (const list of lists) {
    if (!list.id) continue;

    const { data } = await tasksApi.tasks.list({
      tasklist: list.id,
      showCompleted: false,
      maxResults: 100,
    });

    for (const task of data.items ?? []) {
      if (!task.id || !task.title) continue;

      const externalRef = `${list.id}:${task.id}`;
      const { data: existing } = await admin
        .from("tasks")
        .select("id")
        .eq("organization_id", organizationId)
        .eq("external_ref", externalRef)
        .maybeSingle();

      if (existing) continue;

      const dueDate = task.due
        ? new Date(task.due).toISOString()
        : null;

      const { error } = await admin.from("tasks").insert({
        organization_id: organizationId,
        title: task.title,
        due_date: dueDate,
        status: "inbox",
        source: "tasks",
        external_ref: externalRef,
        priority: 2,
        importance: 2,
      });

      if (!error) imported += 1;
    }
  }

  return imported;
}

export async function pushTaskToGoogle(
  auth: GoogleAuthClient,
  params: { title: string; dueDate?: string | null; notes?: string | null },
) {
  const tasksApi = google.tasks({ version: "v1", auth });
  const { data: lists } = await tasksApi.tasklists.list({ maxResults: 1 });
  const listId = lists.items?.[0]?.id;
  if (!listId) return null;

  const { data } = await tasksApi.tasks.insert({
    tasklist: listId,
    requestBody: {
      title: params.title,
      notes: params.notes ?? undefined,
      due: params.dueDate ?? undefined,
    },
  });

  return data.id ? `${listId}:${data.id}` : null;
}
