import Link from "next/link";
import { redirect } from "next/navigation";
import {
  createDocumentRecord,
  generateInvoiceDraft,
  updateDocumentStatus,
} from "@/app/documents/actions";
import { BottomNav } from "@/components/layout/BottomNav";
import { DOC_TYPE_LABELS } from "@/lib/documents/types";
import { getIssuerProfile } from "@/lib/documents/generate";
import { createClient, getProfile } from "@/lib/supabase/server";

export default async function DocumentsPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const [{ data: documents, error }, { data: clients, error: clientsError }] =
    await Promise.all([
      supabase
        .from("documents")
        .select("*, clients(name)")
        .eq("organization_id", profile.organization_id)
        .order("created_at", { ascending: false }),
      supabase
        .from("clients")
        .select("id, name")
        .eq("organization_id", profile.organization_id)
        .order("name"),
    ]);

  if (error) throw error;
  if (clientsError) throw clientsError;

  const issuer = await getIssuerProfile(profile.organization_id).catch(() => null);

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-lg px-4 py-4">
        <h1 className="text-2xl font-semibold text-zinc-900">請求・経費</h1>
        <p className="mt-1 text-sm text-zinc-600">
          請求書の発行・入金管理、受取請求書の記録（経費・確定申告用）
        </p>

        {!issuer ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            書類を発行する前に
            <Link href="/settings/issuer" className="mx-1 underline">
              発行者プロフィール
            </Link>
            を登録してください。
          </div>
        ) : null}

        <div className="mt-4 flex gap-2">
          <Link
            href="/documents/templates"
            className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white"
          >
            テンプレ管理
          </Link>
          <Link
            href="/settings/issuer"
            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm"
          >
            発行者設定
          </Link>
        </div>

        <details className="mt-4 rounded-2xl border border-zinc-200 bg-white p-4">
          <summary className="cursor-pointer text-sm font-medium text-zinc-700">
            手動で記録を追加
          </summary>
          <form action={createDocumentRecord} className="mt-3 space-y-2">
            <select name="clientId" className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm">
              <option value="">クライアント未選択</option>
              {(clients ?? []).map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
            <select name="docType" className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm">
              <option value="invoice">請求書（発行）</option>
              <option value="received">受取請求書（経費）</option>
              <option value="quote">見積書</option>
              <option value="contract">契約書</option>
            </select>
            <input
              name="amount"
              type="number"
              placeholder="金額"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <input
              name="dueDate"
              type="date"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white">
              手動追加
            </button>
          </form>
        </details>

        <details className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-100 p-4">
          <summary className="cursor-pointer text-sm text-zinc-500">
            旧: 簡易 PDF 生成（非推奨）
          </summary>
          <form action={generateInvoiceDraft} className="mt-3 space-y-2">
            <select name="clientId" required className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm">
              {(clients ?? []).map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
            <input
              name="amount"
              type="number"
              required
              placeholder="金額"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <input
              name="notes"
              placeholder="備考"
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-xl border border-zinc-300 px-4 py-2 text-sm">
              PDF 生成
            </button>
          </form>
        </details>

        <ul className="mt-4 space-y-3">
          {(documents ?? []).map((document) => (
            <li key={document.id} className="rounded-2xl border border-zinc-200 bg-white p-4">
              <Link href={`/documents/${document.id}`} className="block">
                <p className="font-medium text-zinc-900">
                  {document.title ??
                    `${document.clients?.name ?? "未紐付け"} · ${DOC_TYPE_LABELS[document.doc_type] ?? document.doc_type}`}
                </p>
                <p className="mt-1 text-sm text-zinc-600">
                  {document.document_number ? `${document.document_number} · ` : ""}
                  {document.amount?.toLocaleString() ?? 0} 円 · {document.status}
                </p>
              </Link>
              <div className="mt-3 flex gap-2">
                {["draft", "sent", "paid", "overdue"].map((status) => (
                  <form key={status} action={updateDocumentStatus.bind(null, document.id, status)}>
                    <button type="submit" className="rounded-lg border border-zinc-200 px-2 py-1 text-xs">
                      {status}
                    </button>
                  </form>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
      <BottomNav />
    </div>
  );
}
