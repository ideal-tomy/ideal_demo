"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function QuickAdd() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    setMessage(null);

    startTransition(async () => {
      try {
        const response = await fetch("/api/quick-add", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: trimmed }),
        });

        const data = (await response.json()) as {
          error?: string;
          task?: { title: string };
        };

        if (!response.ok) {
          setMessage(data.error ?? "タスクの追加に失敗しました。");
          return;
        }

        setInput("");
        setMessage(`追加しました: ${data.task?.title ?? trimmed}`);
        router.refresh();
      } catch {
        setMessage("タスクの追加に失敗しました。");
      }
    });
  }

  return (
    <section className="sticky top-0 z-10 -mx-4 border-b border-zinc-200 bg-zinc-50/95 px-4 py-3 backdrop-blur">
      <form onSubmit={handleSubmit} className="space-y-2">
        <label htmlFor="quick-add" className="sr-only">
          クイック追加
        </label>
        <div className="flex gap-2">
          <input
            id="quick-add"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="例: 西川工業 見積もり 金曜まで 優先高"
            className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 outline-none ring-zinc-900 focus:ring-2"
            disabled={isPending}
          />
          <button
            type="submit"
            disabled={isPending || !input.trim()}
            className="shrink-0 rounded-xl bg-zinc-900 px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPending ? "追加中..." : "追加"}
          </button>
        </div>
        {message ? (
          <p className="text-xs text-zinc-600" aria-live="polite">
            {message}
          </p>
        ) : null}
      </form>
    </section>
  );
}
