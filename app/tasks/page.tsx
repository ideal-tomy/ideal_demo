import { redirect } from "next/navigation";
import { updateTaskMeta, updateTaskStatus } from "@/app/tasks/actions";
import { BottomNav } from "@/components/layout/BottomNav";
import { EmptyState } from "@/components/ui/EmptyState";
import { createClient, getProfile } from "@/lib/supabase/server";

const columns = ["inbox", "todo", "doing", "done"] as const;

const columnLabels: Record<(typeof columns)[number], string> = {
  inbox: "Inbox",
  todo: "Todo",
  doing: "Doing",
  done: "Done",
};

export default async function TasksPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const [{ data: tasks, error }, { data: clients, error: clientsError }] =
    await Promise.all([
      supabase
        .from("tasks")
        .select("*, clients(name)")
        .eq("organization_id", profile.organization_id)
        .order("created_at", { ascending: false }),
      supabase
        .from("clients")
        .select("id, name")
        .eq("organization_id", profile.organization_id)
        .order("name"),
    ]);

  if (error) throw error;
  if (clientsError) throw clientsError;

  const visibleTasks = (tasks ?? []).filter((task) => task.source !== "gmail");

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-6xl px-4 py-4">
        <h1 className="text-2xl font-semibold text-zinc-900">タスク整理</h1>
        <div className="mt-4 grid gap-4 md:grid-cols-4">
          {columns.map((column) => {
            const columnTasks = visibleTasks.filter(
              (task) => task.status === column,
            );
            return (
              <section
                key={column}
                className="rounded-2xl border border-zinc-200 bg-white p-3"
              >
                <h2 className="mb-3 text-sm font-semibold text-zinc-700">
                  {columnLabels[column]}
                </h2>
                <div className="space-y-3">
                  {columnTasks.length === 0 && column === "inbox" ? (
                    <EmptyState
                      title="Inbox は空です"
                      description="ホームの QuickAdd からタスクを追加"
                      actionLabel="ダッシュボードへ"
                      actionHref="/dashboard"
                    />
                  ) : null}
                  {columnTasks.map((task) => (
                    <article
                      key={task.id}
                      className="rounded-xl border border-zinc-100 bg-zinc-50 p-3"
                    >
                      <p className="text-sm font-medium text-zinc-900">
                        {task.title}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {task.clients?.name ?? "未分類"}
                      </p>
                      {column === "inbox" ? (
                        <form action={updateTaskMeta} className="mt-3 space-y-2">
                          <input type="hidden" name="taskId" value={task.id} />
                          <select
                            name="clientId"
                            defaultValue={task.client_id ?? ""}
                            className="w-full rounded-lg border border-zinc-200 px-2 py-1 text-xs"
                          >
                            <option value="">未分類</option>
                            {(clients ?? []).map((client) => (
                              <option key={client.id} value={client.id}>
                                {client.name}
                              </option>
                            ))}
                          </select>
                          <select
                            name="priority"
                            defaultValue={task.priority}
                            className="w-full rounded-lg border border-zinc-200 px-2 py-1 text-xs"
                          >
                            <option value="1">優先: 高</option>
                            <option value="2">優先: 中</option>
                            <option value="3">優先: 低</option>
                          </select>
                          <input type="hidden" name="importance" value={task.importance} />
                          <input type="hidden" name="status" value="todo" />
                          <label className="flex items-center gap-2 text-xs text-zinc-600">
                            <input type="checkbox" name="is_outsourced" />
                            外注
                          </label>
                          <button
                            type="submit"
                            className="w-full rounded-lg bg-zinc-900 px-2 py-1 text-xs text-white"
                          >
                            整理して Todo へ
                          </button>
                        </form>
                      ) : (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {columns
                            .filter((target) => target !== column)
                            .map((target) => (
                              <form
                                key={target}
                                action={updateTaskStatus.bind(null, task.id, target)}
                              >
                                <button
                                  type="submit"
                                  className="rounded-lg border border-zinc-200 px-2 py-1 text-xs"
                                >
                                  {columnLabels[target]}
                                </button>
                              </form>
                            ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
