import { NextResponse } from "next/server";
import { parseQuickAdd } from "@/lib/ai/claude";
import { matchClientByName } from "@/lib/clients/match";
import { createClient, getProfile } from "@/lib/supabase/server";
import type { ParsedQuickAdd, Task } from "@/lib/types";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildFallbackTask(
  organizationId: string,
  rawInput: string,
): Omit<Task, "id" | "created_at" | "completed_at"> {
  return {
    organization_id: organizationId,
    client_id: null,
    title: rawInput.trim(),
    description: null,
    due_date: null,
    priority: 2,
    importance: 2,
    status: "inbox",
    is_outsourced: false,
    assigned_to: null,
    source: "manual",
    external_ref: null,
  };
}

function normalizeParsed(parsed: ParsedQuickAdd, rawInput: string): ParsedQuickAdd {
  return {
    title: parsed.title?.trim() || rawInput.trim(),
    client_name: parsed.client_name?.trim() || null,
    due_date: parsed.due_date,
    priority: parsed.priority ?? 2,
    is_outsourced: Boolean(parsed.is_outsourced),
  };
}

export async function POST(request: Request) {
  const profile = await getProfile();
  if (!profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { input?: string };
  const rawInput = body.input?.trim();

  if (!rawInput) {
    return NextResponse.json({ error: "Input is required." }, { status: 400 });
  }

  const supabase = await createClient();

  const { data: clients, error: clientsError } = await supabase
    .from("clients")
    .select("id, name")
    .eq("organization_id", profile.organization_id);

  if (clientsError) {
    return NextResponse.json({ error: clientsError.message }, { status: 500 });
  }

  let parsed: ParsedQuickAdd | null = null;

  try {
    parsed = await parseQuickAdd(rawInput, todayIsoDate());
  } catch {
    parsed = null;
  }

  const payload = parsed
    ? normalizeParsed(parsed, rawInput)
    : {
        title: rawInput,
        client_name: null,
        due_date: null,
        priority: 2 as const,
        is_outsourced: false,
      };

  const clientId = matchClientByName(payload.client_name, clients ?? []);
  const insertPayload = parsed
    ? {
        organization_id: profile.organization_id,
        client_id: clientId,
        title: payload.title,
        description: null,
        due_date: payload.due_date,
        priority: payload.priority ?? 2,
        importance: 2,
        status: "inbox",
        is_outsourced: payload.is_outsourced,
        assigned_to: null,
        source: "nlp",
        external_ref: null,
      }
    : buildFallbackTask(profile.organization_id, rawInput);

  const { data: task, error: insertError } = await supabase
    .from("tasks")
    .insert(insertPayload)
    .select("*")
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ task });
}
