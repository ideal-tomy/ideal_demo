import { createAdminClient } from "@/lib/supabase/admin";

export async function createInvitation(params: {
  organizationId: string;
  email: string;
  role?: string;
}) {
  const token = crypto.randomUUID();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("invitations")
    .insert({
      organization_id: params.organizationId,
      email: params.email.trim(),
      role: params.role ?? "member",
      token,
      expires_at: expiresAt.toISOString(),
    })
    .select("*")
    .single();

  if (error) throw error;

  const inviteUrl = `${process.env.NEXT_PUBLIC_APP_URL}/invite/${token}`;
  return { invitation: data, inviteUrl };
}
