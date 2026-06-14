import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/supabase/server";

export default async function MarketingPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <div className="min-h-full bg-zinc-950 text-white">
      <main className="mx-auto flex max-w-4xl flex-col gap-10 px-6 py-16">
        <p className="text-sm uppercase tracking-[0.2em] text-zinc-400">Business OS</p>
        <h1 className="max-w-2xl text-4xl font-semibold leading-tight md:text-5xl">
          今日やることを、Google 連携と AI で一緒に整理する業務 OS
        </h1>
        <p className="max-w-2xl text-lg leading-8 text-zinc-300">
          クライアント管理、タスク、請求書、Gmail 返信、Calendar を1つのホーム画面に。
          フリーランスと小規模事業者のための個人向け業務ダッシュボード。
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-full bg-white px-6 py-3 text-sm font-medium text-zinc-950"
          >
            Google で始める
          </Link>
          <Link
            href="/privacy"
            className="rounded-full border border-zinc-700 px-6 py-3 text-sm text-zinc-200"
          >
            プライバシーポリシー
          </Link>
        </div>
        <section className="grid gap-4 md:grid-cols-3">
          {[
            "今日のフォーカス3件",
            "Gmail 未返信アラート",
            "請求書 PDF と入金管理",
          ].map((item) => (
            <div key={item} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 text-zinc-200">
              {item}
            </div>
          ))}
        </section>
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
          <h2 className="text-lg font-semibold">料金</h2>
          <p className="mt-2 text-zinc-300">Free: 個人利用 / Pro: チーム招待と優先サポート</p>
        </section>
      </main>
    </div>
  );
}
