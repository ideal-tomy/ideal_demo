import Link from "next/link";
import { redirect } from "next/navigation";
import { createDocumentTemplate } from "@/app/documents/templates/actions";
import { BottomNav } from "@/components/layout/BottomNav";
import { DOC_TYPE_LABELS } from "@/lib/documents/types";
import { createClient, getProfile } from "@/lib/supabase/server";

export default async function DocumentTemplatesPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const [{ data: templates, error }, { data: clients, error: clientsError }] =
    await Promise.all([
      supabase
        .from("document_templates")
        .select("*, clients(name)")
        .eq("organization_id", profile.organization_id)
        .order("updated_at", { ascending: false }),
      supabase
        .from("clients")
        .select("id, name")
        .eq("organization_id", profile.organization_id)
        .order("name"),
    ]);

  if (error) throw error;
  if (clientsError) throw clientsError;

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-lg space-y-4 px-4 py-4">
        <Link href="/documents" className="text-sm text-zinc-600 underline">
          ← 請求・経費
        </Link>
        <h1 className="text-2xl font-semibold text-zinc-900">書類テンプレ</h1>
        <p className="text-sm text-zinc-600">
          請求書・見積書・契約書のひな形。下書き生成で PDF まで自動作成します。
        </p>

        <form
          action={createDocumentTemplate}
          className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4"
        >
          <p className="text-sm font-medium text-zinc-900">新規テンプレ</p>
          <input
            name="name"
            required
            placeholder="テンプレ名（例: 西川工業 月次保守請求）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <select name="docType" required className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm">
            <option value="invoice">請求書</option>
            <option value="quote">見積書</option>
            <option value="contract">契約書</option>
          </select>
          <select name="clientId" className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm">
            <option value="">クライアント共通</option>
            {(clients ?? []).map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
          <input
            name="subject"
            placeholder="件名（請求・見積）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <input
            name="contractTitle"
            placeholder="契約書タイトル（契約書のみ）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              name="lineDescription"
              placeholder="明細摘要"
              className="rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <input
              name="unitPrice"
              type="number"
              placeholder="単価（税抜）"
              className="rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
          </div>
          <textarea
            name="notes"
            rows={2}
            placeholder="備考（1行ずつ）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <textarea
            name="clauses"
            rows={3}
            placeholder="契約条文（見出しと本文を---で区切る）"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              name="issueDayOfMonth"
              type="number"
              min={1}
              max={31}
              placeholder="請求日（毎月N日）"
              className="rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <input
              name="paymentDueDayOfMonth"
              type="number"
              min={1}
              max={31}
              placeholder="入金期日（毎月N日）"
              className="rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input type="checkbox" name="enableRecurrence" />
            毎月自動で下書き作成（Phase E）
          </label>
          <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white">
            テンプレを作成
          </button>
        </form>

        <ul className="space-y-3">
          {(templates ?? []).map((template) => (
            <li
              key={template.id}
              className="rounded-2xl border border-zinc-200 bg-white p-4"
            >
              <Link href={`/documents/templates/${template.id}`} className="block">
                <p className="font-medium text-zinc-900">{template.name}</p>
                <p className="mt-1 text-sm text-zinc-600">
                  {DOC_TYPE_LABELS[template.doc_type] ?? template.doc_type}
                  {template.clients?.name ? ` · ${template.clients.name}` : ""}
                  {template.recurrence ? " · 定期" : ""}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <BottomNav />
    </div>
  );
}
