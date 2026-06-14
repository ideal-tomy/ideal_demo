import {
  createClientDomain,
  deleteClientDomain,
} from "@/app/clients/[id]/actions";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  DOMAIN_ENVIRONMENTS,
  formatDateJa,
  isExpiringSoon,
} from "@/lib/clients/format";
import type { ClientDomain } from "@/lib/types";

type ClientDomainsSectionProps = {
  clientId: string;
  domains: ClientDomain[];
};

function ExpiryBadge({ label, date }: { label: string; date: string | null }) {
  if (!date) return null;
  const soon = isExpiringSoon(date);
  return (
    <span
      className={
        soon
          ? "rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900"
          : "text-xs text-zinc-500"
      }
    >
      {label}: {formatDateJa(date)}
    </span>
  );
}

export function ClientDomainsSection({
  clientId,
  domains,
}: ClientDomainsSectionProps) {
  return (
    <section className="mt-6">
      <h2 className="text-sm font-semibold text-zinc-900">ドメイン</h2>

      <ul className="mt-3 space-y-2">
        {domains.length === 0 ? (
          <li>
            <EmptyState
              title="ドメインがありません"
              example="example.com · 更新日を入れると期限管理できます"
            />
          </li>
        ) : (
          domains.map((domain) => (
            <li
              key={domain.id}
              className="rounded-xl border border-zinc-200 bg-white p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-zinc-900">{domain.hostname}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {DOMAIN_ENVIRONMENTS.find((e) => e.value === domain.environment)
                      ?.label ?? domain.environment}
                    {domain.registrar ? ` · ${domain.registrar}` : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <ExpiryBadge label="更新" date={domain.expires_at} />
                    <ExpiryBadge label="SSL" date={domain.ssl_expires_at} />
                  </div>
                  {domain.dns_managed_by ? (
                    <p className="mt-1 text-xs text-zinc-500">
                      DNS: {domain.dns_managed_by}
                    </p>
                  ) : null}
                </div>
                <form
                  action={deleteClientDomain.bind(null, domain.id, clientId)}
                >
                  <button type="submit" className="text-xs text-zinc-400 underline">
                    削除
                  </button>
                </form>
              </div>
            </li>
          ))
        )}
      </ul>

      <details className="mt-3 rounded-2xl border border-zinc-200 bg-white">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-zinc-700">
          + ドメインを追加
        </summary>
        <form action={createClientDomain} className="space-y-2 border-t border-zinc-100 p-4">
          <input type="hidden" name="clientId" value={clientId} />
          <input
            name="hostname"
            required
            placeholder="example.com"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <select
            name="environment"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          >
            {DOMAIN_ENVIRONMENTS.map((env) => (
              <option key={env.value} value={env.value}>
                {env.label}
              </option>
            ))}
          </select>
          <input
            name="registrar"
            placeholder="レジストラ（お名前.com 等）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="expiresAt"
            type="date"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="sslExpiresAt"
            type="date"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="dnsManagedBy"
            placeholder="DNS管理（Cloudflare 等）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="notes"
            placeholder="メモ"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white"
          >
            追加
          </button>
        </form>
      </details>
    </section>
  );
}
