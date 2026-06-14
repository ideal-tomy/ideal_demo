import assert from "node:assert/strict";
import { resolveIssueDate, resolvePaymentDueDate } from "@/lib/documents/dates";
import { mergeFinancialDocument } from "@/lib/documents/merge";
import { formatDocumentNumber } from "@/lib/documents/numbering";
import { calculateTax } from "@/lib/documents/tax";
import type { DocumentTemplate, IssuerProfile } from "@/lib/documents/types";
import { resolveContractClauses } from "@/lib/documents/variables";

const tax = calculateTax([
  { description: "保守", quantity: 1, unit_price: 15000, tax_rate: 10 },
]);
assert.equal(tax.subtotal, 15000);
assert.equal(tax.taxTotal, 1500);
assert.equal(tax.total, 16500);

assert.equal(formatDocumentNumber("INV", 12, 10, "-129"), "INV-0000000012-129");

const reference = new Date("2026-06-13T00:00:00+09:00");
assert.equal(resolveIssueDate(9, reference), "2026-06-09");
assert.equal(resolvePaymentDueDate(25, reference), "2026-06-25");

const issuer: IssuerProfile = {
  id: "i1",
  organization_id: "org",
  company_name: "ideal合同会社",
  representative_name: "富井 亮輔",
  postal_code: "194-0011",
  address: "東京都町田市",
  invoice_reg_number: null,
  bank_name: "GMOあおぞらネット銀行",
  bank_branch: "法人第二営業部",
  bank_account_type: "普通",
  bank_account_number: "1899050",
  bank_account_holder: "ideal合同会社",
  default_notes: null,
  created_at: new Date().toISOString(),
};

const template: DocumentTemplate = {
  id: "t1",
  organization_id: "org",
  client_id: "c1",
  doc_type: "invoice",
  layout_key: "financial_jp_v1",
  name: "月次保守",
  default_payload: {
    subject: "webサイト運用_保守管理費用",
    line_items: [{ description: "保守", quantity: 1, unit_price: 15000, tax_rate: 10 }],
    notes: ["サーバー管理"],
    issue_day_of_month: 9,
    payment_due_day_of_month: 25,
  },
  email_template: null,
  recurrence: { frequency: "monthly", issue_day_of_month: 9, payment_due_day_of_month: 25 },
  is_active: true,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const merged = mergeFinancialDocument({
  template,
  client: {
    id: "c1",
    name: "サンリット",
    email: null,
    legal_name: null,
    billing_postal_code: "243-0433",
    billing_address: "神奈川県海老名市",
    billing_recipient: null,
  },
  issuer,
  documentNumber: "INV-0000000012-129",
  referenceDate: reference,
});

assert.equal(merged.issue_date, "2026-06-09");
assert.equal(merged.payment_due_date, "2026-06-25");
assert.equal(merged.tax.total, 16500);
assert.ok(merged.client.recipient.includes("御中"));

const clauses = resolveContractClauses(
  [{ heading: "第1条", body: "{{client_name}}と{{company_name}}" }],
  { client_name: "A社", company_name: "B社" },
);
assert.equal(clauses[0].body, "A社とB社");

console.log("Phase 3 document verification passed.");
