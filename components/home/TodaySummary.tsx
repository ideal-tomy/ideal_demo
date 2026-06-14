import type { AiBriefing, DashboardSummary } from "@/lib/types";

type TodaySummaryProps = {
  summary: DashboardSummary;
  briefing: AiBriefing | null;
};

export function TodaySummary({ summary, briefing }: TodaySummaryProps) {
  const text =
    briefing?.summary ??
    `未完了タスク ${summary.activeCount} 件・期限超過 ${summary.overdueCount} 件・inbox ${summary.inboxCount} 件`;

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
        今日のひとこと
      </p>
      <p className="mt-2 text-base leading-7 text-zinc-900">{text}</p>
    </section>
  );
}
