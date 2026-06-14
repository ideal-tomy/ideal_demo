import Link from "next/link";
import { redirect } from "next/navigation";
import { saveLineUserId, startCheckout } from "@/app/settings/actions";
import { BottomNav } from "@/components/layout/BottomNav";
import { createClient, getProfile } from "@/lib/supabase/server";

export default async function SettingsPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data: org } = await supabase
    .from("organizations")
    .select("name, plan_type")
    .eq("id", profile.organization_id)
    .single();

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-lg space-y-4 px-4 py-4">
        <h1 className="text-2xl font-semibold text-zinc-900">設定</h1>

        <section className="rounded-2xl border border-zinc-200 bg-white p-4">
          <p className="text-sm text-zinc-600">組織: {org?.name}</p>
          <p className="mt-1 text-sm text-zinc-600">プラン: {org?.plan_type ?? "free"}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Link href="/settings/issuer" className="text-sm text-zinc-900 underline">
              発行者プロフィール
            </Link>
            {profile.role === "owner" ? (
              <>
                <Link href="/settings/team" className="text-sm text-zinc-900 underline">
                  チーム管理
                </Link>
                <form action={startCheckout}>
                  <button type="submit" className="text-sm text-zinc-900 underline">
                    Pro にアップグレード
                  </button>
                </form>
              </>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-zinc-900">LINE 通知</h2>
          <form action={saveLineUserId} className="mt-3 space-y-2">
            <input
              name="lineUserId"
              defaultValue={profile.line_user_id ?? ""}
              placeholder="LINE User ID"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white">
              保存
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm text-zinc-600">
          <Link href="/privacy" className="underline">プライバシーポリシー</Link>
          {" · "}
          <Link href="/terms" className="underline">利用規約</Link>
        </section>
      </div>
      <BottomNav />
    </div>
  );
}
