import Link from "next/link";
import { redirect } from "next/navigation";
import {
  deleteDocumentTemplate,
  generateDraftFromTemplate,
  updateDocumentTemplate,
} from "@/app/documents/templates/actions";
import { BottomNav } from "@/components/layout/BottomNav";
import { DOC_TYPE_LABELS } from "@/lib/documents/types";
import type {
  ContractTemplatePayload,
  FinancialTemplatePayload,
} from "@/lib/documents/types";
import { createClient, getProfile } from "@/lib/supabase/server";

export default async function DocumentTemplateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const [{ data: template, error }, { data: clients }] = await Promise.all([
    supabase
      .from("document_templates")
      .select("*, clients(name)")
      .eq("id", id)
      .eq("organization_id", profile.organization_id)
      .single(),
    supabase
      .from("clients")
      .select("id, name")
      .eq("organization_id", profile.organization_id)
      .order("name"),
  ]);

  if (error || !template) redirect("/documents/templates");

  const financial =
    template.doc_type !== "contract"
      ? (template.default_payload as FinancialTemplatePayload)
      : null;
  const contract =
    template.doc_type === "contract"
      ? (template.default_payload as ContractTemplatePayload)
      : null;

  return (
    <div className="min-h-full bg-zinc-50 pb-24">
      <div className="mx-auto max-w-lg space-y-4 px-4 py-4">
        <Link href="/documents/templates" className="text-sm text-zinc-600 underline">
          ← テンプレ一覧
        </Link>
        <h1 className="text-2xl font-semibold text-zinc-900">{template.name}</h1>
        <p className="text-sm text-zinc-600">
          {DOC_TYPE_LABELS[template.doc_type] ?? template.doc_type}
        </p>

        <form
          action={updateDocumentTemplate.bind(null, id)}
          className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4"
        >
          <input
            name="name"
            required
            defaultValue={template.name}
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <select
            name="docType"
            defaultValue={template.doc_type}
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          >
            <option value="invoice">請求書</option>
            <option value="quote">見積書</option>
            <option value="contract">契約書</option>
          </select>
          <select
            name="clientId"
            defaultValue={template.client_id ?? ""}
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          >
            <option value="">クライアント共通</option>
            {(clients ?? []).map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>

          {financial ? (
            <>
              <input
                name="subject"
                defaultValue={financial.subject}
                placeholder="件名"
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
              <input
                name="lineDescription"
                defaultValue={financial.line_items?.[0]?.description}
                placeholder="明細摘要"
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
              <input
                name="unitPrice"
                type="number"
                defaultValue={financial.line_items?.[0]?.unit_price}
                placeholder="単価"
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
              <input type="hidden" name="quantity" value="1" />
              <input type="hidden" name="taxRate" value="10" />
              <textarea
                name="notes"
                rows={3}
                defaultValue={(financial.notes ?? []).join("\n")}
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  name="issueDayOfMonth"
                  type="number"
                  defaultValue={financial.issue_day_of_month ?? template.recurrence?.issue_day_of_month}
                  placeholder="請求日"
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                />
                <input
                  name="paymentDueDayOfMonth"
                  type="number"
                  defaultValue={
                    financial.payment_due_day_of_month ??
                    template.recurrence?.payment_due_day_of_month
                  }
                  placeholder="入金期日"
                  className="rounded-xl border border-zinc-200 px-3 py-2 text-sm"
                />
              </div>
            </>
          ) : null}

          {contract ? (
            <>
              <input
                name="contractTitle"
                defaultValue={contract.title}
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
              <input
                name="serviceName"
                defaultValue={String(contract.variables?.service_name ?? "")}
                placeholder="サービス名"
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
              <textarea
                name="clauses"
                rows={6}
                defaultValue={(contract.clauses ?? [])
                  .map((c) => `${c.heading}\n${c.body}`)
                  .join("\n---\n")}
                className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
              />
            </>
          ) : null}

          <input
            name="emailSubject"
            defaultValue={template.email_template?.subject ?? ""}
            placeholder="メール件名テンプレ"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />
          <textarea
            name="emailBody"
            rows={3}
            defaultValue={template.email_template?.body ?? ""}
            placeholder="メール本文テンプレ"
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
          />

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="enableRecurrence"
              defaultChecked={Boolean(template.recurrence)}
            />
            毎月自動下書き
          </label>

          <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2 text-sm text-white">
            保存
          </button>
        </form>

        <form action={generateDraftFromTemplate.bind(null, id)}>
          <button
            type="submit"
            className="w-full rounded-xl border border-zinc-900 bg-white px-4 py-3 text-sm font-medium text-zinc-900"
          >
            このテンプレから下書きを生成
          </button>
        </form>

        <form action={deleteDocumentTemplate.bind(null, id)}>
          <button type="submit" className="text-sm text-red-600 underline">
            テンプレを削除
          </button>
        </form>
      </div>
      <BottomNav />
    </div>
  );
}
