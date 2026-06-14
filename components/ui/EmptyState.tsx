import Link from "next/link";

type EmptyStateProps = {
  title: string;
  description?: string;
  example?: string;
  actionLabel?: string;
  actionHref?: string;
};

export function EmptyState({
  title,
  description,
  example,
  actionLabel,
  actionHref,
}: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50/80 p-4 text-center">
      <p className="text-sm font-medium text-zinc-700">{title}</p>
      {description ? (
        <p className="mt-1 text-xs text-zinc-500">{description}</p>
      ) : null}
      {example ? (
        <p className="mt-2 text-xs text-zinc-400">例: {example}</p>
      ) : null}
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="mt-3 inline-block text-xs font-medium text-zinc-700 underline"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
