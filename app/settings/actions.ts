"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createInvitation } from "@/lib/invitations/service";
import { getStripe } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient, getProfile } from "@/lib/supabase/server";

export async function acceptInvitation(token: string) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const admin = createAdminClient();
  const { data: invitation, error } = await admin
    .from("invitations")
    .select("*")
    .eq("token", token)
    .is("accepted_at", null)
    .maybeSingle();

  if (error || !invitation) throw new Error("Invalid invitation.");
  if (new Date(invitation.expires_at).getTime() < Date.now()) {
    throw new Error("Invitation expired.");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email || user.email.toLowerCase() !== invitation.email.toLowerCase()) {
    throw new Error("Invitation email mismatch.");
  }

  await admin
    .from("profiles")
    .update({
      organization_id: invitation.organization_id,
      role: invitation.role,
    })
    .eq("id", profile.id);

  await admin
    .from("invitations")
    .update({ accepted_at: new Date().toISOString() })
    .eq("id", invitation.id);

  revalidatePath("/dashboard");
}

export async function saveLineUserId(formData: FormData) {
  const profile = await getProfile();
  if (!profile) throw new Error("Unauthorized");

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ line_user_id: String(formData.get("lineUserId") ?? "").trim() || null })
    .eq("id", profile.id);

  if (error) throw error;
  revalidatePath("/settings");
}

export async function createTeamInvitation(formData: FormData) {
  const profile = await getProfile();
  if (!profile || profile.role !== "owner") throw new Error("Forbidden");

  await createInvitation({
    organizationId: profile.organization_id,
    email: String(formData.get("email") ?? ""),
    role: String(formData.get("role") ?? "member"),
  });

  revalidatePath("/settings/team");
}

export async function startCheckout() {
  const profile = await getProfile();
  if (!profile || profile.role !== "owner") throw new Error("Forbidden");

  const admin = createAdminClient();
  const { data: org } = await admin
    .from("organizations")
    .select("*")
    .eq("id", profile.organization_id)
    .single();

  if (!org) throw new Error("Organization not found.");

  const stripe = getStripe();
  let customerId = org.stripe_customer_id;
  if (!customerId) {
    const customer = await stripe.customers.create({
      name: org.name,
      metadata: { organization_id: org.id },
    });
    customerId = customer.id;
    await admin
      .from("organizations")
      .update({ stripe_customer_id: customerId })
      .eq("id", org.id);
  }

  const priceId = process.env.STRIPE_PRO_PRICE_ID;
  if (!priceId) throw new Error("STRIPE_PRO_PRICE_ID is not configured.");

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/settings?success=1`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/settings?canceled=1`,
    metadata: { organization_id: org.id },
  });

  if (!session.url) throw new Error("Checkout session URL missing.");
  redirect(session.url);
}
