import type { ClientStripItem } from "@/lib/types";

type ClientStripProps = {
  items: ClientStripItem[];
};

function formatDate(value: string | null): string {
  if (!value) return "未連絡";
  return new Intl.DateTimeFormat("ja-JP", {
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

export function ClientStrip({ items }: ClientStripProps) {
  if (items.length === 0) return null;

  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold text-zinc-900">案件サマリー</h2>
      <div className="flex gap-3 overflow-x-auto pb-1">
        {items.map((item) => (
          <article
            key={item.id}
            className="min-w-[180px] shrink-0 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <h3 className="font-medium text-zinc-900">{item.name}</h3>
            <p className="mt-2 text-sm text-zinc-600">
              未対応 {item.openTaskCount} 件
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              最終連絡 {formatDate(item.lastContactAt)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              請求 {item.documentStatus ?? "なし"}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
