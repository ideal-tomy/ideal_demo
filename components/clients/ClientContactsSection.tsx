import {
  createClientContact,
  deleteClientContact,
} from "@/app/clients/[id]/actions";
import { EmptyState } from "@/components/ui/EmptyState";
import type { ClientContact } from "@/lib/types";

type ClientContactsSectionProps = {
  clientId: string;
  contacts: ClientContact[];
};

export function ClientContactsSection({
  clientId,
  contacts,
}: ClientContactsSectionProps) {
  return (
    <section className="mt-6">
      <h2 className="text-sm font-semibold text-zinc-900">連絡先</h2>

      <ul className="mt-3 space-y-2">
        {contacts.length === 0 ? (
          <li>
            <EmptyState
              title="連絡先がありません"
              example="代表 / tanaka@example.com / LINEグループ名"
            />
          </li>
        ) : (
          contacts.map((contact) => (
            <li
              key={contact.id}
              className="rounded-xl border border-zinc-200 bg-white p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium text-zinc-900">
                    {contact.name}
                    {contact.role ? (
                      <span className="ml-2 text-xs text-zinc-500">
                        ({contact.role})
                      </span>
                    ) : null}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {contact.is_primary ? (
                      <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-600">
                        主
                      </span>
                    ) : null}
                    {contact.is_billing ? (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                        請求
                      </span>
                    ) : null}
                  </div>
                  {contact.email ? (
                    <a
                      href={`mailto:${contact.email}`}
                      className="mt-1 block text-sm text-blue-600 underline"
                    >
                      {contact.email}
                    </a>
                  ) : null}
                  {contact.phone ? (
                    <p className="text-sm text-zinc-600">{contact.phone}</p>
                  ) : null}
                  {contact.line_id ? (
                    <p className="text-sm text-zinc-600">LINE: {contact.line_id}</p>
                  ) : null}
                  {contact.notes ? (
                    <p className="mt-1 text-xs text-zinc-500">{contact.notes}</p>
                  ) : null}
                </div>
                <form
                  action={deleteClientContact.bind(null, contact.id, clientId)}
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
          + 連絡先を追加
        </summary>
        <form action={createClientContact} className="space-y-2 border-t border-zinc-100 p-4">
          <input type="hidden" name="clientId" value={clientId} />
          <input
            name="name"
            required
            placeholder="氏名"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="role"
            placeholder="役割（代表 / 技術 / 経理 等）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="email"
            placeholder="メール"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="phone"
            placeholder="電話"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="lineId"
            placeholder="LINE ID / グループ名"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input type="checkbox" name="isPrimary" />
            主連絡先（Gmail連携用）
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input type="checkbox" name="isBilling" />
            請求送付先
          </label>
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
