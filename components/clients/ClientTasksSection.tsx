import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Task } from "@/lib/types";

type ClientTasksSectionProps = {
  tasks: Task[];
};

export function ClientTasksSection({ tasks }: ClientTasksSectionProps) {
  return (
    <section className="mt-6">
      <h2 className="text-sm font-semibold text-zinc-900">未完了タスク</h2>
      <ul className="mt-2 space-y-2">
        {tasks.length === 0 ? (
          <li>
            <EmptyState
              title="未完了タスクがありません"
              description="ホームの QuickAdd から依頼を追加できます"
              actionLabel="ダッシュボードへ"
              actionHref="/dashboard"
            />
          </li>
        ) : (
          tasks.map((task) => (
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
      <Link
        href="/tasks"
        className="mt-2 inline-block text-xs text-zinc-600 underline"
      >
        タスクボードで整理 →
      </Link>
    </section>
  );
}
