import Link from "next/link";
import { redirect } from "next/navigation";
import { createClientAsset, deleteClientAsset } from "@/app/clients/[id]/actions";
import { BottomNav } from "@/components/layout/BottomNav";
import { createClient, getProfile } from "@/lib/supabase/server";

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const [{ data: client, error }, { data: tasks }, { data: assets }] =
    await Promise.all([
      supabase
        .from("clients")
        .select("*")
        .eq("id", id)
        .eq("organization_id", profile.organization_id)
        .single(),
      supabase
        .from("tasks")
        .select("*")
        .eq("client_id", id)
        .eq("organization_id", profile.organization_id)
        .neq("status", "done")
        .order("created_at", { ascending: false }),
      supabase
        .from("client_assets")
        .select("*")
        .eq("client_id", id)
        .eq("organization_id", profile.organization_id)
        .order("created_at", { ascending: false }),
    ]);

  if (error || !client) redirect("/clients");

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-lg px-4 py-4">
        <Link href="/clients" className="text-sm text-zinc-500 underline">
          ← 案件一覧
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-900">{client.name}</h1>
        <p className="mt-1 text-sm text-zinc-600">{client.email ?? "メール未設定"}</p>
        {client.notes ? (
          <p className="mt-3 rounded-xl bg-white p-3 text-sm text-zinc-700">
            {client.notes}
          </p>
        ) : null}

        <section className="mt-6">
          <h2 className="text-sm font-semibold text-zinc-900">未完了タスク</h2>
          <ul className="mt-2 space-y-2">
            {(tasks ?? []).length === 0 ? (
              <li className="text-xs text-zinc-500">タスクなし</li>
            ) : (
              (tasks ?? []).map((task) => (
                <li
                  key={task.id}
                  className="rounded-xl border border-zinc-200 bg-white p-3 text-sm"
                >
                  {task.title}
                  <span className="ml-2 text-xs text-zinc-500">{task.status}</span>
                </li>
              ))
            )}
          </ul>
          <Link href="/tasks" className="mt-2 inline-block text-xs text-zinc-600 underline">
            タスクボードで整理 →
          </Link>
        </section>

        <section className="mt-6">
          <h2 className="text-sm font-semibold text-zinc-900">
            ログイン / SaaS（ブックマーク）
          </h2>
          <form action={createClientAsset} className="mt-3 space-y-2 rounded-2xl border border-zinc-200 bg-white p-4">
            <input type="hidden" name="clientId" value={client.id} />
            <input
              name="label"
              required
              placeholder="例: 客先管理画面 / Notion"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <input
              name="url"
              placeholder="URL"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <input
              name="username"
              placeholder="ログインID"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <input
              name="passwordHint"
              placeholder="パスワードのヒント（本体は保存しない）"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <select name="category" className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm">
              <option value="login">ログイン</option>
              <option value="saas">SaaS</option>
              <option value="other">その他</option>
            </select>
            <input
              name="notes"
              placeholder="メモ"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white">
              追加
            </button>
          </form>

          <ul className="mt-4 space-y-2">
            {(assets ?? []).map((asset) => (
              <li
                key={asset.id}
                className="rounded-xl border border-zinc-200 bg-white p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-zinc-900">{asset.label}</p>
                    <p className="mt-1 text-xs text-zinc-500">{asset.category}</p>
                    {asset.url ? (
                      <a
                        href={asset.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 block text-sm text-blue-600 underline"
                      >
                        {asset.url}
                      </a>
                    ) : null}
                    {asset.username ? (
                      <p className="mt-1 text-sm text-zinc-600">ID: {asset.username}</p>
                    ) : null}
                    {asset.password_hint ? (
                      <p className="mt-1 text-xs text-zinc-500">
                        ヒント: {asset.password_hint}
                      </p>
                    ) : null}
                  </div>
                  <form action={deleteClientAsset.bind(null, asset.id, client.id)}>
                    <button type="submit" className="text-xs text-zinc-400 underline">
                      削除
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <BottomNav />
    </div>
  );
}
