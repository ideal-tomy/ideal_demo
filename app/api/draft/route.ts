import { NextResponse } from "next/server";
import { createEmailDraft, createInvoiceDocument } from "@/lib/draft/service";
import { createClient, getProfile } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const profile = await getProfile();
  if (!profile) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    type?: "email" | "invoice";
    clientId?: string;
    subject?: string;
    amount?: number;
    notes?: string;
    threadId?: string;
  };

  if (!body.type || !body.clientId) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("*")
    .eq("id", body.clientId)
    .eq("organization_id", profile.organization_id)
    .single();

  if (clientError || !client) {
    return NextResponse.json({ error: "Client not found." }, { status: 404 });
  }

  try {
    if (body.type === "email") {
      const result = await createEmailDraft({
        profile,
        client,
        subject: body.subject,
        notes: body.notes,
        threadId: body.threadId,
      });
      return NextResponse.json(result);
    }

    const document = await createInvoiceDocument({
      profile,
      client,
      amount: body.amount ?? 0,
      notes: body.notes,
    });
    return NextResponse.json({ document });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Draft failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
