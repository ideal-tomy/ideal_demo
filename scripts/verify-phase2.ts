import assert from "node:assert/strict";
import { buildClientEmailMapFromRows } from "@/lib/clients/email-map";
import { buildMoneyAlertData, buildClientStripItems } from "@/lib/dashboard/data";
import { focusScore } from "@/lib/scoring";
import { getTodayTasks } from "@/lib/scoring/today";
import type { CalendarEventSummary, DocumentWithClient, Task } from "@/lib/types";

const now = new Date("2026-06-13T09:00:00.000Z");
const calendarEvents: CalendarEventSummary[] = [
  {
    id: "evt-1",
    summary: "打合せ",
    start: "2026-06-13T09:30:00.000Z",
    end: "2026-06-13T10:30:00.000Z",
  },
];

const task: Task = {
  id: "t1",
  organization_id: "org",
  client_id: null,
  title: "見積提出",
  description: null,
  due_date: "2026-06-13T09:15:00.000Z",
  priority: 1,
  importance: 2,
  status: "todo",
  is_outsourced: false,
  assigned_to: null,
  source: "manual",
  external_ref: null,
  created_at: now.toISOString(),
  completed_at: null,
};

assert.ok(
  focusScore(task, now, calendarEvents) >
    focusScore({ ...task, due_date: "2026-06-20T00:00:00.000Z" }, now, calendarEvents),
);

const money = buildMoneyAlertData([], 2);
assert.equal(money.unrepliedCount, 2);

const strip = buildClientStripItems(
  [{ id: "c1", name: "西川工業", last_contact_at: null }],
  [{ ...task, client_id: "c1" }],
  [] as DocumentWithClient[],
);
assert.equal(strip[0].openTaskCount, 1);

const emailMap = buildClientEmailMapFromRows(
  [{ id: "c1", email: "owner@example.com" }],
  [
    { client_id: "c1", email: "tech@example.com" },
    { client_id: "c2", email: "other@example.com" },
  ],
);
assert.equal(emailMap.get("owner@example.com"), "c1");
assert.equal(emailMap.get("tech@example.com"), "c1");
assert.equal(emailMap.get("other@example.com"), "c2");

const today = getTodayTasks([task], now, calendarEvents, 7);
assert.ok(today.length >= 1);
assert.equal(today[0].task.id, "t1");
assert.ok(today[0].reason.length > 0);
assert.ok(today.length <= 7);

console.log("Phase 2 core verification passed.");
