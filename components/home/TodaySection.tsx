import Link from "next/link";
import { completeTask, snoozeTask } from "@/app/dashboard/actions";
import { EmptyState } from "@/components/ui/EmptyState";
import type { TodayTaskItem } from "@/lib/scoring/today";
import type { TaskWithClient } from "@/lib/types";

function formatDueDate(value: string | null): string {
  if (!value) return "期限なし";
  return new Intl.DateTimeFormat("ja-JP", {
    month: "short",
    day: "numeric",
    weekday: "short",
  }).format(new Date(value));
}

type TodaySectionProps = {
  items: Array<{ item: TodayTaskItem; task: TaskWithClient }>;
  totalActive: number;
};

export function TodaySection({ items, totalActive }: TodaySectionProps) {
  const countLabel = `${items.length}/${Math.min(totalActive, 7)}`;

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-zinc-900">今日</h2>
        <span className="text-xs text-zinc-500">{countLabel}</span>
      </div>

      {items.length === 0 ? (
        <div className="mt-3">
          <EmptyState
            title="今日のタスクはありません"
            description="QuickAdd で LINE の依頼を1行追加"
            actionLabel="タスク一覧"
            actionHref="/tasks"
          />
        </div>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map(({ item, task }) => (
            <li
              key={task.id}
              className="rounded-xl border border-zinc-100 bg-zinc-50 p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-xs text-zinc-700">
                  {item.reason}
                </span>
                {task.client_id && task.clients?.name ? (
                  <Link
                    href={`/clients/${task.client_id}`}
                    className="text-xs text-blue-600 underline"
                  >
                    {task.clients.name}
                  </Link>
                ) : (
                  <span className="text-xs text-zinc-500">未分類</span>
                )}
              </div>
              <h3 className="mt-2 text-sm font-medium text-zinc-900">
                {task.title}
              </h3>
              <p className="mt-1 text-xs text-zinc-500">
                {formatDueDate(task.due_date)}
              </p>
              <div className="mt-3 flex gap-2">
                <form action={completeTask.bind(null, task.id)}>
                  <button
                    type="submit"
                    className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    完了
                  </button>
                </form>
                <form action={snoozeTask.bind(null, task.id)}>
                  <button
                    type="submit"
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700"
                  >
                    後で
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
