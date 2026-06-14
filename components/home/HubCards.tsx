import Link from "next/link";

type HubCardsProps = {
  taskCount: number;
  todoCount: number;
  inboxCount: number;
  draftCount: number;
  sentCount: number;
  overdueCount: number;
  clientCount: number;
};

export function HubCards({
  taskCount,
  todoCount,
  inboxCount,
  draftCount,
  sentCount,
  overdueCount,
  clientCount,
}: HubCardsProps) {
  return (
    <section className="grid gap-3 md:grid-cols-3">
      <Link
        href="/tasks"
        className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-zinc-300"
      >
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          ① タスク
        </p>
        <h3 className="mt-2 text-lg font-semibold text-zinc-900">タスク一覧</h3>
        <p className="mt-2 text-sm text-zinc-600">
          未完了 {taskCount} 件 · Todo {todoCount} · Inbox {inboxCount}
        </p>
        <p className="mt-3 text-xs text-zinc-500">Kanban で整理 →</p>
      </Link>

      <Link
        href="/documents"
        className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-zinc-300"
      >
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          ② 請求関連
        </p>
        <h3 className="mt-2 text-lg font-semibold text-zinc-900">請求・経費</h3>
        <p className="mt-2 text-sm text-zinc-600">
          未請求 {draftCount} · 入金待ち {sentCount} · 超過 {overdueCount}
        </p>
        <p className="mt-3 text-xs text-zinc-500">
          請求発行・受取確認（確定申告用）→
        </p>
      </Link>

      <Link
        href="/clients"
        className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-zinc-300"
      >
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          ③ クライアント
        </p>
        <h3 className="mt-2 text-lg font-semibold text-zinc-900">案件・ブックマーク</h3>
        <p className="mt-2 text-sm text-zinc-600">
          登録 {clientCount} 件 · ログイン/SaaS情報を管理
        </p>
        <p className="mt-3 text-xs text-zinc-500">客先アカウント一覧 →</p>
      </Link>
    </section>
  );
}
