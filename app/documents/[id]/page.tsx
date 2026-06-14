import Link from "next/link";
import { redirect } from "next/navigation";
import {
  createGmailDraftForDocument,
  getDocumentDownloadUrl,
  regenerateDocumentPdfAction,
  updateDocumentPayload,
  updateDocumentStatus,
} from "@/app/documents/actions";
import { BottomNav } from "@/components/layout/BottomNav";
import { DOC_TYPE_LABELS } from "@/lib/documents/types";
import type { ContractDocumentPayload, FinancialDocumentPayload } from "@/lib/documents/types";
import { isFinancialPayload } from "@/lib/documents/types";
import { createClient, getProfile } from "@/lib/supabase/server";

export default async function DocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data: document, error } = await supabase
    .from("documents")
    .select("*, clients(name, email)")
    .eq("id", id)
    .eq("organization_id", profile.organization_id)
    .single();

  if (error || !document) redirect("/documents");

  const payload = document.payload as FinancialDocumentPayload | ContractDocumentPayload;
  const pdfUrl = document.storage_path
    ? await getDocumentDownloadUrl(id).catch(() => null)
    : null;

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-lg space-y-4 px-4 py-4">
        <Link href="/documents" className="text-sm text-zinc-600 underline">
          ← 請求・経費
        </Link>

        <header>
          <h1 className="text-2xl font-semibold text-zinc-900">
            {document.title ?? DOC_TYPE_LABELS[document.doc_type] ?? document.doc_type}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            {document.clients?.name ?? "未紐付け"} · {document.document_number ?? "番号未設定"} ·{" "}
            {document.status}
          </p>
          {document.period_label ? (
            <p className="text-sm text-zinc-500">{document.period_label}</p>
          ) : null}
        </header>

        {isFinancialPayload(payload) ? (
          <form
            action={updateDocumentPayload.bind(null, id)}
            className="space-y-2 rounded-2xl border border-zinc-200 bg-white p-4"
          >
            <p className="text-sm font-medium">内容編集</p>
            <input
              name="subject"
              defaultValue={payload.subject}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <input
              name="issueDate"
              type="date"
              defaultValue={payload.issue_date}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <input
              name="paymentDueDate"
              type="date"
              defaultValue={payload.payment_due_date ?? ""}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <textarea
              name="notes"
              rows={3}
              defaultValue={(payload.notes ?? []).join("\n")}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <p className="text-sm text-zinc-600">
              合計: {payload.tax?.total?.toLocaleString() ?? document.amount?.toLocaleString()} 円
            </p>
            <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white">
              保存して PDF 再生成
            </button>
          </form>
        ) : (
          <form
            action={updateDocumentPayload.bind(null, id)}
            className="space-y-2 rounded-2xl border border-zinc-200 bg-white p-4"
          >
            <p className="text-sm font-medium">契約内容編集</p>
            <input
              name="title"
              defaultValue={payload.title}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <input
              name="effectiveDate"
              type="date"
              defaultValue={payload.effective_date ?? ""}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white">
              保存して PDF 再生成
            </button>
          </form>
        )}

        <div className="flex flex-wrap gap-2">
          <form action={regenerateDocumentPdfAction.bind(null, id)}>
            <button
              type="submit"
              className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm"
            >
              PDF 再生成
            </button>
          </form>
          {pdfUrl ? (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm"
            >
              PDF を開く
            </a>
          ) : null}
          <form action={createGmailDraftForDocument.bind(null, id)}>
            <button
              type="submit"
              className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white"
            >
              Gmail 下書き作成
            </button>
          </form>
        </div>

        {document.gmail_draft_id ? (
          <a
            href="https://mail.google.com/mail/u/0/#drafts"
            target="_blank"
            rel="noreferrer"
            className="block text-sm text-blue-600 underline"
          >
            Gmail の下書きを開く →
          </a>
        ) : null}

        <div className="flex flex-wrap gap-2">
          {["draft", "sent", "paid", "overdue"].map((status) => (
            <form key={status} action={updateDocumentStatus.bind(null, id, status)}>
              <button type="submit" className="rounded-lg border border-zinc-200 px-2 py-1 text-xs">
                {status}
              </button>
            </form>
          ))}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
