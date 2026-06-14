"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type QuickAddChip = {
  label: string;
  value: string;
  warning?: boolean;
};

export function QuickAdd() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [chips, setChips] = useState<QuickAddChip[] | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    setChips(null);
    setErrorMessage(null);

    startTransition(async () => {
      try {
        const response = await fetch("/api/quick-add", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: trimmed }),
        });

        const data = (await response.json()) as {
          error?: string;
          chips?: QuickAddChip[];
        };

        if (!response.ok) {
          setErrorMessage(data.error ?? "タスクの追加に失敗しました。");
          return;
        }

        setInput("");
        setChips(data.chips ?? null);
        router.refresh();
      } catch {
        setErrorMessage("タスクの追加に失敗しました。");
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
        {errorMessage ? (
          <p className="text-xs text-red-600" aria-live="polite">
            {errorMessage}
          </p>
        ) : null}
        {chips ? (
          <div className="flex flex-wrap gap-2" aria-live="polite">
            {chips.map((chip) => (
              <span
                key={`${chip.label}-${chip.value}`}
                className={
                  chip.warning
                    ? "rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-900"
                    : "rounded-full bg-zinc-200 px-2 py-1 text-xs text-zinc-800"
                }
              >
                {chip.label}: {chip.value}
              </span>
            ))}
          </div>
        ) : null}
      </form>
    </section>
  );
}
