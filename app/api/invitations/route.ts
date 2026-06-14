import { NextResponse } from "next/server";
import { createInvitation } from "@/lib/invitations/service";
import { getProfile } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const profile = await getProfile();
  if (!profile || profile.role !== "owner") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json()) as { email?: string; role?: string };
  const email = body.email?.trim();
  if (!email) {
    return NextResponse.json({ error: "Email required." }, { status: 400 });
  }

  try {
    const result = await createInvitation({
      organizationId: profile.organization_id,
      email,
      role: body.role,
    });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
