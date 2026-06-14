import Link from "next/link";
import { redirect } from "next/navigation";
import { createClientRecord } from "@/app/clients/actions";
import { BottomNav } from "@/components/layout/BottomNav";
import { createClient, getProfile } from "@/lib/supabase/server";

export default async function ClientsPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data: clients, error } = await supabase
    .from("clients")
    .select("*")
    .eq("organization_id", profile.organization_id)
    .order("name");

  if (error) throw error;

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-lg px-4 py-4">
        <h1 className="text-2xl font-semibold text-zinc-900">クライアント</h1>
        <p className="mt-1 text-sm text-zinc-600">
          案件情報・ログイン/SaaS・タスクをまとめて管理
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
            placeholder="メール（請求・Gmail連携用）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="phone"
            placeholder="電話 / LINEメモ"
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
          {(clients ?? []).map((client) => (
            <li key={client.id}>
              <Link
                href={`/clients/${client.id}`}
                className="block rounded-2xl border border-zinc-200 bg-white p-4 transition hover:border-zinc-300"
              >
                <p className="font-medium text-zinc-900">{client.name}</p>
                <p className="mt-1 text-sm text-zinc-600">
                  {client.email ?? "メール未設定"}
                </p>
                <p className="mt-2 text-xs text-zinc-500">詳細・ブックマーク →</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <BottomNav />
    </div>
  );
}
