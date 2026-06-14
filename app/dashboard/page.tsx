import { redirect } from "next/navigation";
import { CompactStats } from "@/components/home/CompactStats";
import { DashboardZones } from "@/components/home/DashboardZones";
import { EmailCheckNotice } from "@/components/home/EmailCheckNotice";
import { HubCards } from "@/components/home/HubCards";
import { QuickAdd } from "@/components/home/QuickAdd";
import { SyncStatusBanner } from "@/components/home/SyncStatusBanner";
import { TodaySection } from "@/components/home/TodaySection";
import { BottomNav } from "@/components/layout/BottomNav";
import { buildMoneyAlertData } from "@/lib/dashboard/data";
import { getSyncState, syncIfStale } from "@/lib/google/sync";
import {
  buildDashboardSummary,
  getActionRequiredTasks,
  getImportantTasks,
  getUrgentTasks,
} from "@/lib/scoring";
import { getTodayTasks } from "@/lib/scoring/today";
import { createClient, getProfile } from "@/lib/supabase/server";
import type {
  CalendarEventSummary,
  DocumentWithClient,
  Task,
  TaskWithClient,
} from "@/lib/types";

function mapTasks(
  selected: Task[],
  taskRows: TaskWithClient[],
): TaskWithClient[] {
  return selected
    .map((task) => taskRows.find((row) => row.id === task.id))
    .filter((task): task is TaskWithClient => Boolean(task));
}

export default async function DashboardPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let syncErrors: string[] = [];

  if (user?.email) {
    const syncResult = await syncIfStale({
      profileId: profile.id,
      organizationId: profile.organization_id,
      userEmail: user.email,
    });
    syncErrors = syncResult?.errors ?? [];
  }

  const syncState = await getSyncState(profile.id);
  const calendarEvents =
    (syncState?.calendar_events as CalendarEventSummary[] | null) ?? [];

  const [{ data: tasks, error: tasksError }, { data: documents, error: documentsError }, { data: clients, error: clientsError }] =
    await Promise.all([
      supabase
        .from("tasks")
        .select("*, clients(name)")
        .eq("organization_id", profile.organization_id)
        .order("created_at", { ascending: false }),
      supabase
        .from("documents")
        .select("*, clients(name)")
        .eq("organization_id", profile.organization_id)
        .order("created_at", { ascending: false }),
      supabase
        .from("clients")
        .select("id")
        .eq("organization_id", profile.organization_id),
    ]);

  if (tasksError) throw tasksError;
  if (documentsError) throw documentsError;
  if (clientsError) throw clientsError;

  const taskRows = (tasks ?? []) as TaskWithClient[];
  const plainTasks = taskRows as Task[];
  const now = new Date();
  const summary = buildDashboardSummary(plainTasks, now);

  const moneyAlert = buildMoneyAlertData(
    (documents ?? []) as DocumentWithClient[],
    syncState?.unreplied_count ?? 0,
  );

  const todayItems = getTodayTasks(plainTasks, now, calendarEvents, 7)
    .map((item) => {
      const task = taskRows.find((row) => row.id === item.task.id);
      return task ? { item, task } : null;
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            ダッシュボード
          </h1>
          <CompactStats summary={summary} />
        </header>

        <QuickAdd />
        <SyncStatusBanner errors={syncErrors} />
        <EmailCheckNotice unrepliedCount={syncState?.unreplied_count ?? 0} />

        <TodaySection items={todayItems} totalActive={summary.activeCount} />

        <HubCards
          taskCount={summary.activeCount}
          todoCount={summary.todoCount}
          inboxCount={summary.inboxCount}
          draftCount={moneyAlert.draftCount}
          sentCount={moneyAlert.sentCount}
          overdueCount={moneyAlert.overdueCount}
          clientCount={(clients ?? []).length}
        />

        <DashboardZones
          urgent={mapTasks(getUrgentTasks(plainTasks, now, calendarEvents), taskRows)}
          important={mapTasks(
            getImportantTasks(plainTasks, now, calendarEvents),
            taskRows,
          )}
          actionRequired={mapTasks(
            getActionRequiredTasks(plainTasks, now, calendarEvents),
            taskRows,
          )}
          moneySummary={{
            draftCount: moneyAlert.draftCount,
            sentCount: moneyAlert.sentCount,
            overdueCount: moneyAlert.overdueCount,
          }}
        />
      </div>
      <BottomNav />
    </div>
  );
}
