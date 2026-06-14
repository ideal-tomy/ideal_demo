import type { CalendarEventSummary } from "@/lib/google/calendar";
import type { Task } from "@/lib/types";

function calendarUrgencyBoost(
  task: Task,
  now: Date,
  calendarEvents?: CalendarEventSummary[],
): number {
  if (!calendarEvents?.length || !task.due_date) return 0;

  const due = new Date(task.due_date).getTime();
  const oneHour = 60 * 60 * 1000;

  for (const event of calendarEvents) {
    const eventStart = new Date(event.start).getTime();
    if (eventStart > now.getTime() && eventStart - now.getTime() <= oneHour) {
      if (due <= eventStart) return 15;
    }
  }

  return 0;
}

export function focusScore(
  task: Task,
  now = new Date(),
  calendarEvents?: CalendarEventSummary[],
): number {
  const daysLeft = task.due_date
    ? (new Date(task.due_date).getTime() - now.getTime()) / 86400000
    : 999;
  const urgency =
    daysLeft < 0 ? 100 :
    daysLeft < 1 ? 60 :
    daysLeft < 3 ? 40 :
    daysLeft < 7 ? 20 : 5;
  const prio = (4 - task.priority) * 10;
  const imp = (4 - task.importance) * 10;
  const calendarBoost = calendarUrgencyBoost(task, now, calendarEvents);
  return urgency + prio + imp + calendarBoost;
}

export function isDashboardTask(task: Task): boolean {
  if (task.status === "done" || task.is_outsourced) return false;
  if (task.source === "gmail" && !task.client_id) return false;
  return true;
}

function activeTasks(tasks: Task[]): Task[] {
  return tasks.filter(isDashboardTask);
}

export function getFocusTasks(
  tasks: Task[],
  now = new Date(),
  calendarEvents?: CalendarEventSummary[],
): Task[] {
  return activeTasks(tasks)
    .sort(
      (a, b) =>
        focusScore(b, now, calendarEvents) -
        focusScore(a, now, calendarEvents),
    )
    .slice(0, 3);
}

function daysLeft(task: Task, now: Date): number {
  if (!task.due_date) return 999;
  return (new Date(task.due_date).getTime() - now.getTime()) / 86400000;
}

function isUrgent(task: Task, now: Date): boolean {
  const left = daysLeft(task, now);
  return left < 1 || task.priority === 1;
}

function isImportant(task: Task, now: Date): boolean {
  if (isUrgent(task, now)) return false;
  return task.importance === 1 || task.priority === 1;
}

function isActionRequired(task: Task): boolean {
  if (task.client_id && task.source !== "gmail") return true;
  if (task.client_id && task.source === "gmail") return true;
  if (task.title.includes("LINE") || task.title.includes("返信")) return true;
  return task.status === "inbox" && task.client_id !== null;
}

export function getUrgentTasks(
  tasks: Task[],
  now = new Date(),
  calendarEvents?: CalendarEventSummary[],
  limit = 2,
): Task[] {
  return activeTasks(tasks)
    .filter((task) => isUrgent(task, now))
    .sort(
      (a, b) =>
        focusScore(b, now, calendarEvents) -
        focusScore(a, now, calendarEvents),
    )
    .slice(0, limit);
}

export function getImportantTasks(
  tasks: Task[],
  now = new Date(),
  calendarEvents?: CalendarEventSummary[],
  limit = 2,
): Task[] {
  const urgentIds = new Set(
    getUrgentTasks(tasks, now, calendarEvents, 99).map((t) => t.id),
  );

  return activeTasks(tasks)
    .filter((task) => !urgentIds.has(task.id) && isImportant(task, now))
    .sort(
      (a, b) =>
        focusScore(b, now, calendarEvents) -
        focusScore(a, now, calendarEvents),
    )
    .slice(0, limit);
}

export function getActionRequiredTasks(
  tasks: Task[],
  now = new Date(),
  calendarEvents?: CalendarEventSummary[],
  limit = 2,
): Task[] {
  const usedIds = new Set([
    ...getUrgentTasks(tasks, now, calendarEvents, 99).map((t) => t.id),
    ...getImportantTasks(tasks, now, calendarEvents, 99).map((t) => t.id),
  ]);

  return activeTasks(tasks)
    .filter((task) => !usedIds.has(task.id) && isActionRequired(task))
    .sort(
      (a, b) =>
        focusScore(b, now, calendarEvents) -
        focusScore(a, now, calendarEvents),
    )
    .slice(0, limit);
}

export function buildDashboardSummary(tasks: Task[], now = new Date()): {
  activeCount: number;
  overdueCount: number;
  inboxCount: number;
  todoCount: number;
} {
  const active = activeTasks(tasks);
  const overdue = active.filter((t) => daysLeft(t, now) < 0);

  return {
    activeCount: active.length,
    overdueCount: overdue.length,
    inboxCount: tasks.filter((t) => t.status === "inbox").length,
    todoCount: tasks.filter((t) => t.status === "todo" || t.status === "doing")
      .length,
  };
}
