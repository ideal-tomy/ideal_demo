import { updateClientProfile } from "@/app/clients/[id]/actions";
import type { Client } from "@/lib/types";

type ClientHeaderProps = {
  client: Client;
};

export function ClientHeader({ client }: ClientHeaderProps) {
  return (
    <header>
      <div className="flex items-start justify-between gap-2">
        <h1 className="text-2xl font-semibold text-zinc-900">{client.name}</h1>
        {client.contract_status ? (
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600">
            {client.contract_status}
          </span>
        ) : null}
      </div>
      {client.legal_name && client.legal_name !== client.name ? (
        <p className="mt-1 text-sm text-zinc-500">{client.legal_name}</p>
      ) : null}

      <form
        action={updateClientProfile}
        className="mt-4 space-y-2 rounded-2xl border border-zinc-200 bg-white p-4"
      >
        <input type="hidden" name="clientId" value={client.id} />
        <label className="block text-xs font-medium text-zinc-500">代表サイト</label>
        <input
          name="primaryWebsite"
          defaultValue={client.primary_website ?? ""}
          placeholder="https://example.com"
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
        />
        <label className="block text-xs font-medium text-zinc-500">
          主メール（Gmail連携）
        </label>
        <input
          name="email"
          defaultValue={client.email ?? ""}
          placeholder="contact@example.com"
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
        />
        <label className="block text-xs font-medium text-zinc-500">メモ</label>
        <textarea
          name="notes"
          defaultValue={client.notes ?? ""}
          rows={2}
          placeholder="案件メモ"
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
        />
        <label className="block text-xs font-medium text-zinc-500">請求メモ</label>
        <input
          name="billingNotes"
          defaultValue={client.billing_notes ?? ""}
          placeholder="請求サイクルなど"
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
        />
        <p className="pt-2 text-xs font-medium text-zinc-500">請求先住所（書類テンプレ用）</p>
        <input
          name="billingRecipient"
          defaultValue={client.billing_recipient ?? ""}
          placeholder="宛名（未入力時は社名+御中）"
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
        />
        <input
          name="billingPostalCode"
          defaultValue={client.billing_postal_code ?? ""}
          placeholder="郵便番号"
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
        />
        <textarea
          name="billingAddress"
          defaultValue={client.billing_address ?? ""}
          rows={2}
          placeholder="住所"
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white"
        >
          保存
        </button>
      </form>

      {client.primary_website ? (
        <a
          href={client.primary_website}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-block text-sm text-blue-600 underline"
        >
          サイトを開く →
        </a>
      ) : null}
    </header>
  );
}
