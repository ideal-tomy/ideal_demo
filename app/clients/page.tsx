import Link from "next/link";
import { redirect } from "next/navigation";
import { createClientRecord } from "@/app/clients/actions";
import { BottomNav } from "@/components/layout/BottomNav";
import { buildClientListItems } from "@/lib/clients/list-data";
import { createClient, getProfile } from "@/lib/supabase/server";
import type { Client } from "@/lib/types";

export default async function ClientsPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const orgId = profile.organization_id;

  const [
    { data: clients, error },
    { data: domains },
    { data: services },
    { data: tasks },
  ] = await Promise.all([
    supabase.from("clients").select("*").eq("organization_id", orgId).order("name"),
    supabase
      .from("client_domains")
      .select("client_id, hostname, environment")
      .eq("organization_id", orgId),
    supabase
      .from("client_services")
      .select("client_id, provider")
      .eq("organization_id", orgId),
    supabase
      .from("tasks")
      .select("client_id, status")
      .eq("organization_id", orgId),
  ]);

  if (error) throw error;

  const listItems = buildClientListItems(
    (clients ?? []) as Client[],
    domains ?? [],
    services ?? [],
    tasks ?? [],
  );

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-lg px-4 py-4">
        <h1 className="text-2xl font-semibold text-zinc-900">クライアント</h1>
        <p className="mt-1 text-sm text-zinc-600">
          案件・連絡先・ドメイン・サービスを管理
        </p>

        <form
          action={createClientRecord}
          className="mt-4 space-y-2 rounded-2xl border border-zinc-200 bg-white p-4"
        >
          <input
            name="name"
            required
            placeholder="クライアント名"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="email"
            placeholder="代表メール（Gmail連携用）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="phone"
            placeholder="電話"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="primaryWebsite"
            placeholder="代表サイト URL（任意）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white"
          >
            追加
          </button>
        </form>

        <ul className="mt-4 space-y-3">
          {listItems.map((client) => {
            const providerLabel =
              client.serviceProviders.length > 0
                ? client.serviceProviders.join(" / ")
                : client.serviceCount > 0
                  ? "サービス登録あり"
                  : null;

            return (
              <li key={client.id}>
                <Link
                  href={`/clients/${client.id}`}
                  className="block rounded-2xl border border-zinc-200 bg-white p-4 transition hover:border-zinc-300"
                >
                  <p className="font-medium text-zinc-900">{client.name}</p>
                  <p className="mt-1 text-sm text-zinc-600">
                    {[
                      client.primaryDomain,
                      providerLabel,
                      client.openTaskCount > 0
                        ? `タスク${client.openTaskCount}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "詳細未登録"}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    主: {client.email ?? "メール未設定"}
                    {client.domainCount > 0
                      ? ` · ドメイン${client.domainCount}`
                      : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <BottomNav />
    </div>
  );
}
