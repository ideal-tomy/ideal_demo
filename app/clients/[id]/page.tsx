import Link from "next/link";
import { redirect } from "next/navigation";
import { ClientContactsSection } from "@/components/clients/ClientContactsSection";
import { ClientDomainsSection } from "@/components/clients/ClientDomainsSection";
import { ClientHeader } from "@/components/clients/ClientHeader";
import { ClientServicesSection } from "@/components/clients/ClientServicesSection";
import { ClientTasksSection } from "@/components/clients/ClientTasksSection";
import { BottomNav } from "@/components/layout/BottomNav";
import { createClient, getProfile } from "@/lib/supabase/server";
import type {
  Client,
  ClientContact,
  ClientDomain,
  ClientService,
  Task,
} from "@/lib/types";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const [
    { data: client, error },
    { data: contacts },
    { data: domains },
    { data: services },
    { data: tasks },
  ] = await Promise.all([
    supabase
      .from("clients")
      .select("*")
      .eq("id", id)
      .eq("organization_id", profile.organization_id)
      .single(),
    supabase
      .from("client_contacts")
      .select("*")
      .eq("client_id", id)
      .eq("organization_id", profile.organization_id)
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("client_domains")
      .select("*")
      .eq("client_id", id)
      .eq("organization_id", profile.organization_id)
      .order("environment")
      .order("hostname"),
    supabase
      .from("client_services")
      .select("*")
      .eq("client_id", id)
      .eq("organization_id", profile.organization_id)
      .order("provider")
      .order("created_at", { ascending: false }),
      supabase
        .from("tasks")
        .select("*")
        .eq("client_id", id)
        .eq("organization_id", profile.organization_id)
        .neq("source", "gmail")
        .neq("status", "done")
      .order("created_at", { ascending: false }),
  ]);

  if (error || !client) redirect("/clients");

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-lg px-4 py-4">
        <Link href="/clients" className="text-sm text-zinc-500 underline">
          ← 案件一覧
        </Link>

        <div className="mt-2">
          <ClientHeader client={client as Client} />
        </div>

        <ClientContactsSection
          clientId={client.id}
          contacts={(contacts ?? []) as ClientContact[]}
        />
        <ClientDomainsSection
          clientId={client.id}
          domains={(domains ?? []) as ClientDomain[]}
        />
        <ClientServicesSection
          clientId={client.id}
          services={(services ?? []) as ClientService[]}
          domains={(domains ?? []) as ClientDomain[]}
        />
        <ClientTasksSection tasks={(tasks ?? []) as Task[]} />
      </div>
      <BottomNav />
    </div>
  );
}
