"use server";

import { revalidatePath } from "next/cache";
import { createClient, getProfile } from "@/lib/supabase/server";

export async function updateTaskStatus(taskId: string, status: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({
      status,
      completed_at: status === "done" ? new Date().toISOString() : null,
    })
    .eq("id", taskId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
}

export async function updateTaskMeta(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const taskId = String(formData.get("taskId") ?? "");
  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({
      client_id: String(formData.get("clientId") ?? "") || null,
      priority: Number(formData.get("priority") ?? 2),
      importance: Number(formData.get("importance") ?? 2),
      is_outsourced: formData.get("is_outsourced") === "on",
      status: String(formData.get("status") ?? "inbox"),
    })
    .eq("id", taskId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
}
