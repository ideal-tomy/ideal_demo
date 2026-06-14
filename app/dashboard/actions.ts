"use server";

import { revalidatePath } from "next/cache";
import { createClient, getProfile } from "@/lib/supabase/server";

export async function completeTask(taskId: string) {
  const supabase = await createClient();
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const { error } = await supabase
    .from("tasks")
    .update({
      status: "done",
      completed_at: new Date().toISOString(),
    })
    .eq("id", taskId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath("/dashboard");
}

export async function snoozeTask(taskId: string) {
  const supabase = await createClient();
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const { data: task, error: fetchError } = await supabase
    .from("tasks")
    .select("due_date")
    .eq("id", taskId)
    .eq("organization_id", profile.organization_id)
    .single();

  if (fetchError) throw fetchError;

  const base = task.due_date ? new Date(task.due_date) : new Date();
  base.setDate(base.getDate() + 1);

  const { error } = await supabase
    .from("tasks")
    .update({ due_date: base.toISOString() })
    .eq("id", taskId)
    .eq("organization_id", profile.organization_id);

  if (error) throw error;
  revalidatePath("/dashboard");
}
