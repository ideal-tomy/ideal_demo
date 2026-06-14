import {
  createClientService,
  deleteClientService,
} from "@/app/clients/[id]/actions";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  SERVICE_PROVIDERS,
  SERVICE_TYPES,
  formatDateJa,
  isExpiringSoon,
} from "@/lib/clients/format";
import type { ClientDomain, ClientService } from "@/lib/types";

type ClientServicesSectionProps = {
  clientId: string;
  services: ClientService[];
  domains: ClientDomain[];
};

export function ClientServicesSection({
  clientId,
  services,
  domains,
}: ClientServicesSectionProps) {
  return (
    <section className="mt-6">
      <h2 className="text-sm font-semibold text-zinc-900">利用サービス</h2>

      <ul className="mt-3 space-y-2">
        {services.length === 0 ? (
          <li>
            <EmptyState
              title="サービスがありません"
              example="Cloudflare DNS / Vercel 本番 / GitHub リポジトリ"
            />
          </li>
        ) : (
          services.map((service) => {
            const relatedDomain = domains.find(
              (d) => d.id === service.related_domain_id,
            );
            const link = service.admin_url ?? service.login_url ?? service.url;

            return (
              <li
                key={service.id}
                className="rounded-xl border border-zinc-200 bg-white p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs font-medium uppercase text-zinc-700">
                        {service.provider ?? "other"}
                      </span>
                      <span className="text-xs text-zinc-500">
                        {service.service_type}
                      </span>
                    </div>
                    <p className="mt-1 font-medium text-zinc-900">
                      {service.label}
                    </p>
                    {service.account_name ? (
                      <p className="mt-1 text-sm text-zinc-600">
                        {service.account_name}
                      </p>
                    ) : null}
                    {relatedDomain ? (
                      <p className="mt-1 text-xs text-zinc-500">
                        ドメイン: {relatedDomain.hostname}
                      </p>
                    ) : null}
                    {link ? (
                      <a
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 block text-sm text-blue-600 underline"
                      >
                        {link}
                      </a>
                    ) : null}
                    {service.username ? (
                      <p className="mt-1 text-sm text-zinc-600">
                        ID: {service.username}
                      </p>
                    ) : null}
                    {service.password_hint ? (
                      <p className="mt-1 text-xs text-zinc-500">
                        ヒント: {service.password_hint}
                      </p>
                    ) : null}
                    {service.plan || service.monthly_cost ? (
                      <p className="mt-1 text-xs text-zinc-500">
                        {service.plan ? `${service.plan}` : ""}
                        {service.monthly_cost
                          ? ` · ¥${service.monthly_cost.toLocaleString("ja-JP")}/月`
                          : ""}
                      </p>
                    ) : null}
                    {service.renews_at ? (
                      <p
                        className={
                          isExpiringSoon(service.renews_at)
                            ? "mt-1 text-xs text-amber-700"
                            : "mt-1 text-xs text-zinc-500"
                        }
                      >
                        更新: {formatDateJa(service.renews_at)}
                      </p>
                    ) : null}
                  </div>
                  <form
                    action={deleteClientService.bind(null, service.id, clientId)}
                  >
                    <button
                      type="submit"
                      className="text-xs text-zinc-400 underline"
                    >
                      削除
                    </button>
                  </form>
                </div>
              </li>
            );
          })
        )}
      </ul>

      <details className="mt-3 rounded-2xl border border-zinc-200 bg-white">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-zinc-700">
          + サービスを追加
        </summary>
        <form action={createClientService} className="space-y-2 border-t border-zinc-100 p-4">
          <input type="hidden" name="clientId" value={clientId} />
          <select
            name="provider"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          >
            {SERVICE_PROVIDERS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
          <select
            name="serviceType"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          >
            {SERVICE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <input
            name="label"
            required
            placeholder="例: 本番サイト / 管理画面"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="accountName"
            placeholder="アカウント名 / org / project"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="adminUrl"
            placeholder="管理画面 URL"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="loginUrl"
            placeholder="ログイン URL"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="username"
            placeholder="ログインID"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="passwordHint"
            placeholder="パスワードのヒント（本体は保存しない）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <select
            name="relatedDomainId"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          >
            <option value="">関連ドメインなし</option>
            {domains.map((domain) => (
              <option key={domain.id} value={domain.id}>
                {domain.hostname}
              </option>
            ))}
          </select>
          <input
            name="plan"
            placeholder="プラン（Pro 等）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="monthlyCost"
            type="number"
            placeholder="月額（円）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="renewsAt"
            type="date"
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
