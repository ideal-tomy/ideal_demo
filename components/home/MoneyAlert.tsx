import type { MoneyAlertData } from "@/lib/types";

type MoneyAlertProps = {
  data: MoneyAlertData;
};

function statusLabel(status: string): string {
  if (status === "draft") return "未請求";
  if (status === "sent") return "入金待ち";
  if (status === "overdue") return "期限超過";
  return status;
}

export function MoneyAlert({ data }: MoneyAlertProps) {
  if (
    data.draftCount === 0 &&
    data.sentCount === 0 &&
    data.overdueCount === 0 &&
    data.unrepliedCount === 0
  ) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-amber-700">
        お金・返信アラート
      </p>
      <p className="mt-2 text-sm text-amber-900">
        未請求 {data.draftCount} 件 · 入金待ち {data.sentCount} 件 · 期限超過{" "}
        {data.overdueCount} 件 · 返信遅れ {data.unrepliedCount} 件
      </p>
      {data.items.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {data.items.map((item) => (
            <li
              key={item.id}
              className="rounded-lg bg-white/70 px-3 py-2 text-sm text-amber-950"
            >
              {item.clientName ?? "未紐付け"} · {statusLabel(item.status)} ·{" "}
              {item.amount ? `${item.amount.toLocaleString()}円` : "金額未設定"}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
