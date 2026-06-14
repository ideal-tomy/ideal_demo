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
      {client.primary_website ? (
        <a
          href={client.primary_website}
          target="_blank"
          rel="noreferrer"
          className="mt-2 block text-sm text-blue-600 underline"
        >
          {client.primary_website}
        </a>
      ) : null}
      {client.email ? (
        <p className="mt-1 text-sm text-zinc-600">主メール: {client.email}</p>
      ) : null}
      {client.notes ? (
        <p className="mt-3 rounded-xl bg-white p-3 text-sm text-zinc-700">
          {client.notes}
        </p>
      ) : null}
      {client.billing_notes ? (
        <p className="mt-2 rounded-xl border border-amber-100 bg-amber-50 p-3 text-sm text-amber-900">
          請求メモ: {client.billing_notes}
        </p>
      ) : null}
    </header>
  );
}
