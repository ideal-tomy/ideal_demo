import assert from "node:assert/strict";
import { matchClientByName } from "@/lib/clients/match";
import { focusScore, getUrgentTasks, buildDashboardSummary } from "@/lib/scoring";
import type { Task } from "@/lib/types";

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "task-1",
    organization_id: "org-1",
    client_id: null,
    title: "Sample",
    description: null,
    due_date: null,
    priority: 2,
    importance: 2,
    status: "todo",
    is_outsourced: false,
    assigned_to: null,
    source: "manual",
    external_ref: null,
    created_at: new Date().toISOString(),
    completed_at: null,
    ...overrides,
  };
}

const now = new Date("2026-06-13T09:00:00.000Z");

assert.equal(
  matchClientByName("西川", [
    { id: "c1", name: "西川工業" },
    { id: "c2", name: "田中デザイン" },
  ]),
  "c1",
);

assert.equal(
  matchClientByName("存在しない", [{ id: "c1", name: "西川工業" }]),
  null,
);

assert.ok(
  focusScore(makeTask({ due_date: "2026-06-12T00:00:00.000Z" }), now) >
    focusScore(makeTask({ due_date: "2026-06-20T00:00:00.000Z" }), now),
);

const urgent = getUrgentTasks(
  [
    makeTask({ id: "a", due_date: "2026-06-12T00:00:00.000Z", priority: 1 }),
    makeTask({ id: "b", due_date: "2026-06-20T00:00:00.000Z" }),
  ],
  now,
);

assert.equal(urgent.length, 1);
assert.equal(urgent[0].id, "a");

const summary = buildDashboardSummary(
  [
    makeTask({ status: "inbox" }),
    makeTask({ status: "todo", due_date: "2026-06-12T00:00:00.000Z" }),
    makeTask({ status: "done" }),
  ],
  now,
);

assert.equal(summary.activeCount, 2);
assert.equal(summary.overdueCount, 1);
assert.equal(summary.inboxCount, 1);

console.log("Phase 1 core verification passed.");
