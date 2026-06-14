import { completeTask, snoozeTask } from "@/app/dashboard/actions";
import type { TaskWithClient } from "@/lib/types";

type FocusCardsProps = {
  tasks: TaskWithClient[];
};

function formatDueDate(value: string | null): string {
  if (!value) return "期限なし";
  return new Intl.DateTimeFormat("ja-JP", {
    month: "short",
    day: "numeric",
    weekday: "short",
  }).format(new Date(value));
}

function priorityLabel(priority: number): string {
  if (priority === 1) return "高";
  if (priority === 3) return "低";
  return "中";
}

export function FocusCards({ tasks }: FocusCardsProps) {
  if (tasks.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center">
        <p className="text-sm text-zinc-600">
          フォーカス対象のタスクがありません。上からクイック追加してみましょう。
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-900">今日のフォーカス</h2>
        <span className="text-xs text-zinc-500">上位 {tasks.length} 件</span>
      </div>
      <div className="space-y-3">
        {tasks.map((task) => (
          <article
            key={task.id}
            className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-medium text-zinc-900">
                  {task.title}
                </h3>
                <p className="mt-1 text-sm text-zinc-600">
                  {task.clients?.name ?? "未分類"} · {formatDueDate(task.due_date)}
                </p>
              </div>
              <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-700">
                優先 {priorityLabel(task.priority)}
              </span>
            </div>
            <div className="mt-4 flex gap-2">
              <form action={completeTask.bind(null, task.id)}>
                <button
                  type="submit"
                  className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800"
                >
                  完了
                </button>
              </form>
              <form action={snoozeTask.bind(null, task.id)}>
                <button
                  type="submit"
                  className="rounded-lg border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  後で
                </button>
              </form>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
