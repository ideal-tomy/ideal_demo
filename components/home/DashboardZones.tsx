import { completeTask, snoozeTask } from "@/app/dashboard/actions";
import { EmptyState } from "@/components/ui/EmptyState";
import type { TaskWithClient } from "@/lib/types";

function formatDueDate(value: string | null): string {
  if (!value) return "期限なし";
  return new Intl.DateTimeFormat("ja-JP", {
    month: "short",
    day: "numeric",
    weekday: "short",
  }).format(new Date(value));
}

function TaskCard({ task }: { task: TaskWithClient }) {
  return (
    <article className="rounded-xl border border-zinc-100 bg-zinc-50 p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-medium text-zinc-900">{task.title}</h3>
          <p className="mt-1 text-xs text-zinc-600">
            {task.clients?.name ?? "未分類"} · {formatDueDate(task.due_date)}
          </p>
        </div>
      </div>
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
    </article>
  );
}

type ZoneSectionProps = {
  title: string;
  tasks: TaskWithClient[];
  emptyTitle: string;
  emptyExample?: string;
};

function ZoneSection({ title, tasks, emptyTitle, emptyExample }: ZoneSectionProps) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
      {tasks.length === 0 ? (
        <div className="mt-3">
          <EmptyState title={emptyTitle} example={emptyExample} />
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </div>
      )}
    </section>
  );
}

type DashboardZonesProps = {
  urgent: TaskWithClient[];
  important: TaskWithClient[];
  actionRequired: TaskWithClient[];
  moneySummary: {
    draftCount: number;
    sentCount: number;
    overdueCount: number;
  };
};

export function DashboardZones({
  urgent,
  important,
  actionRequired,
  moneySummary,
}: DashboardZonesProps) {
  const hasMoneyAlert =
    moneySummary.draftCount > 0 ||
    moneySummary.sentCount > 0 ||
    moneySummary.overdueCount > 0;

  return (
    <details className="rounded-2xl border border-zinc-200 bg-white">
      <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-zinc-700">
        詳細ゾーン（今すぐ / 重要 / 要対応 / お金）
      </summary>
      <div className="space-y-3 border-t border-zinc-100 p-4">
        <ZoneSection
          title="今すぐ"
          tasks={urgent}
          emptyTitle="期限が迫ったタスクはありません"
          emptyExample="QuickAdd で期限付きタスクを追加"
        />
        <ZoneSection
          title="重要"
          tasks={important}
          emptyTitle="重要タスクはありません"
        />
        <ZoneSection
          title="要対応"
          tasks={actionRequired}
          emptyTitle="要対応タスクはありません"
          emptyExample="クライアント名付きで QuickAdd"
        />
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <h2 className="text-sm font-semibold text-amber-900">お金</h2>
          {hasMoneyAlert ? (
            <ul className="mt-3 space-y-1 text-sm text-amber-950">
              {moneySummary.draftCount > 0 ? (
                <li>未請求 {moneySummary.draftCount} 件</li>
              ) : null}
              {moneySummary.sentCount > 0 ? (
                <li>入金待ち {moneySummary.sentCount} 件</li>
              ) : null}
              {moneySummary.overdueCount > 0 ? (
                <li>期限超過 {moneySummary.overdueCount} 件</li>
              ) : null}
            </ul>
          ) : (
            <div className="mt-3">
              <EmptyState title="請求・入金の問題はありません" />
            </div>
          )}
          <a
            href="/documents"
            className="mt-3 inline-block text-xs font-medium text-amber-900 underline"
          >
            請求・経費を確認 →
          </a>
        </section>
      </div>
    </details>
  );
}
