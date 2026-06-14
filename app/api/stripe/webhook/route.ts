import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const stripe = getStripe();
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook not configured." }, { status: 400 });
  }

  const payload = await request.text();
  let event;

  try {
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const admin = createAdminClient();

  if (
    event.type === "checkout.session.completed" ||
    event.type === "customer.subscription.updated"
  ) {
    const data = event.data.object as {
      metadata?: { organization_id?: string };
      subscription?: string;
      customer?: string;
    };

    const organizationId = data.metadata?.organization_id;
    if (organizationId) {
      await admin
        .from("organizations")
        .update({
          plan_type: "pro",
          stripe_subscription_id:
            typeof data.subscription === "string" ? data.subscription : null,
          stripe_customer_id:
            typeof data.customer === "string" ? data.customer : null,
        })
        .eq("id", organizationId);
    }
  }

  if (event.type === "customer.subscription.deleted") {
    const data = event.data.object as { customer?: string };
    if (data.customer) {
      await admin
        .from("organizations")
        .update({ plan_type: "free", stripe_subscription_id: null })
        .eq("stripe_customer_id", data.customer);
    }
  }

  return NextResponse.json({ received: true });
}
