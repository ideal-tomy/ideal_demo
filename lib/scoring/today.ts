import type { CalendarEventSummary } from "@/lib/google/calendar";
import type { Task } from "@/lib/types";
import {
  focusScore,
  getActionRequiredTasks,
  getImportantTasks,
  getUrgentTasks,
  isDashboardTask,
} from "@/lib/scoring";

export type TodayTaskItem = {
  task: Task;
  reason: string;
};

function daysLeft(task: Task, now: Date): number {
  if (!task.due_date) return 999;
  return (new Date(task.due_date).getTime() - now.getTime()) / 86400000;
}

function urgentReason(task: Task, now: Date): string {
  const left = daysLeft(task, now);
  if (left < 0) return "期限超過";
  if (left < 1) return "期限今日";
  if (task.priority === 1) return "優先度高";
  return "今すぐ";
}

export function getTodayTasks(
  tasks: Task[],
  now = new Date(),
  calendarEvents?: CalendarEventSummary[],
  limit = 7,
): TodayTaskItem[] {
  const items: TodayTaskItem[] = [];
  const usedIds = new Set<string>();

  const addBatch = (batch: Task[], reasonFn: (task: Task) => string) => {
    for (const task of batch) {
      if (usedIds.has(task.id)) continue;
      if (items.length >= limit) return;
      usedIds.add(task.id);
      items.push({ task, reason: reasonFn(task) });
    }
  };

  addBatch(
    getUrgentTasks(tasks, now, calendarEvents, 99),
    (task) => urgentReason(task, now),
  );
  addBatch(
    getImportantTasks(tasks, now, calendarEvents, 99),
    () => "重要",
  );
  addBatch(
    getActionRequiredTasks(tasks, now, calendarEvents, 99),
    () => "要対応",
  );

  if (items.length < limit) {
    const remaining = tasks
      .filter((task) => isDashboardTask(task) && !usedIds.has(task.id))
      .sort(
        (a, b) =>
          focusScore(b, now, calendarEvents) -
          focusScore(a, now, calendarEvents),
      );

    for (const task of remaining) {
      if (items.length >= limit) break;
      usedIds.add(task.id);
      items.push({ task, reason: "未整理" });
    }
  }

  return items.sort(
    (a, b) =>
      focusScore(b.task, now, calendarEvents) -
      focusScore(a.task, now, calendarEvents),
  );
}
