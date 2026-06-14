import type { DashboardSummary } from "@/lib/types";

type CompactStatsProps = {
  summary: DashboardSummary;
};

export function CompactStats({ summary }: CompactStatsProps) {
  return (
    <p className="text-sm text-zinc-600">
      未完了 {summary.activeCount} · 期限超過 {summary.overdueCount} · inbox{" "}
      {summary.inboxCount}
    </p>
  );
}
