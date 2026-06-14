import React from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { JP_FONT } from "@/lib/documents/pdf/fonts";
import type { FinancialDocumentPayload } from "@/lib/documents/types";
import { DOC_TYPE_LABELS } from "@/lib/documents/types";

const styles = StyleSheet.create({
  page: {
    fontFamily: JP_FONT,
    fontSize: 9,
    padding: 40,
    color: "#111",
  },
  title: {
    fontSize: 18,
    textAlign: "center",
    marginBottom: 24,
    fontWeight: 700,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  clientBlock: {
    width: "55%",
  },
  metaBlock: {
    width: "40%",
    alignItems: "flex-end",
  },
  clientName: {
    fontSize: 11,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#111",
    paddingBottom: 2,
  },
  issuerBlock: {
    marginTop: 8,
    alignItems: "flex-end",
    fontSize: 8,
    lineHeight: 1.4,
  },
  subject: {
    marginTop: 12,
    marginBottom: 8,
    fontSize: 10,
  },
  summaryBox: {
    borderWidth: 1,
    borderColor: "#333",
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#ccc",
  },
  summaryLabel: {
    width: "30%",
    padding: 6,
    backgroundColor: "#f5f5f5",
    borderRightWidth: 1,
    borderRightColor: "#ccc",
  },
  summaryValue: {
    flex: 1,
    padding: 6,
  },
  totalRow: {
    flexDirection: "row",
    padding: 8,
    alignItems: "center",
  },
  totalLabel: {
    width: "30%",
    fontSize: 10,
  },
  totalValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: 700,
  },
  table: {
    borderWidth: 1,
    borderColor: "#333",
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f0f0f0",
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
    minHeight: 22,
  },
  colDesc: { width: "46%", padding: 4, borderRightWidth: 1, borderRightColor: "#ddd" },
  colQty: { width: "12%", padding: 4, textAlign: "right", borderRightWidth: 1, borderRightColor: "#ddd" },
  colUnit: { width: "21%", padding: 4, textAlign: "right", borderRightWidth: 1, borderRightColor: "#ddd" },
  colAmount: { width: "21%", padding: 4, textAlign: "right" },
  headerCell: { padding: 4, fontSize: 8, fontWeight: 700 },
  notes: {
    marginTop: 8,
    fontSize: 8,
    lineHeight: 1.5,
    width: "55%",
  },
  taxBreakdown: {
    marginTop: 8,
    alignSelf: "flex-end",
    width: "40%",
    fontSize: 8,
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 6,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: "center",
    fontSize: 8,
    color: "#666",
  },
});

function yen(n: number): string {
  return `${n.toLocaleString("ja-JP")}円`;
}

type Props = {
  docType: "invoice" | "quote";
  payload: FinancialDocumentPayload;
};

export function FinancialJpDocument({ docType, payload }: Props) {
  const title = DOC_TYPE_LABELS[docType] ?? docType;
  const bankParts = [
    payload.issuer.bank_name,
    payload.issuer.bank_branch,
    payload.issuer.bank_account_type,
    payload.issuer.bank_account_number,
    payload.issuer.bank_account_holder,
  ].filter(Boolean);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{title}</Text>

        <View style={styles.row}>
          <View style={styles.clientBlock}>
            <Text style={styles.clientName}>{payload.client.recipient}</Text>
            {payload.client.postal_code ? (
              <Text>〒{payload.client.postal_code}</Text>
            ) : null}
            {payload.client.address ? <Text>{payload.client.address}</Text> : null}
          </View>
          <View style={styles.metaBlock}>
            <Text>
              {docType === "invoice" ? "請求日" : "見積日"}: {payload.issue_date}
            </Text>
            <Text>
              {docType === "invoice" ? "請求書番号" : "見積番号"}: {payload.document_number}
            </Text>
            <View style={styles.issuerBlock}>
              <Text>{payload.issuer.company_name}</Text>
              {payload.issuer.representative_name ? (
                <Text>{payload.issuer.representative_name}</Text>
              ) : null}
              {payload.issuer.postal_code ? (
                <Text>〒{payload.issuer.postal_code}</Text>
              ) : null}
              {payload.issuer.address ? <Text>{payload.issuer.address}</Text> : null}
              {payload.issuer.invoice_reg_number ? (
                <Text>登録番号: {payload.issuer.invoice_reg_number}</Text>
              ) : null}
            </View>
          </View>
        </View>

        <Text style={styles.subject}>件名　{payload.subject}</Text>

        <View style={styles.summaryBox}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>小計</Text>
            <Text style={styles.summaryValue}>{yen(payload.tax.subtotal)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>消費税</Text>
            <Text style={styles.summaryValue}>{yen(payload.tax.taxTotal)}</Text>
          </View>
          {payload.payment_due_date ? (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>入金期日</Text>
              <Text style={styles.summaryValue}>{payload.payment_due_date}</Text>
            </View>
          ) : null}
          {bankParts.length > 0 ? (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>振込先</Text>
              <Text style={styles.summaryValue}>{bankParts.join(" ")}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>
            {docType === "invoice" ? "請求金額" : "見積金額"}
          </Text>
          <Text style={styles.totalValue}>{yen(payload.tax.total)}</Text>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.colDesc, styles.headerCell]}>摘要</Text>
            <Text style={[styles.colQty, styles.headerCell]}>数量</Text>
            <Text style={[styles.colUnit, styles.headerCell]}>単価</Text>
            <Text style={[styles.colAmount, styles.headerCell]}>明細金額</Text>
          </View>
          {payload.line_items.map((item, index) => (
            <View key={index} style={styles.tableRow}>
              <Text style={styles.colDesc}>{item.description}</Text>
              <Text style={styles.colQty}>{item.quantity}</Text>
              <Text style={styles.colUnit}>{item.unit_price.toLocaleString("ja-JP")}</Text>
              <Text style={styles.colAmount}>
                {Math.round(item.quantity * item.unit_price).toLocaleString("ja-JP")}
              </Text>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View style={styles.notes}>
            <Text>備考</Text>
            {(payload.notes ?? []).map((note, i) => (
              <Text key={i}>{note}</Text>
            ))}
          </View>
          {payload.tax.taxBreakdown.length > 0 ? (
            <View style={styles.taxBreakdown}>
              {payload.tax.taxBreakdown.map((row) => (
                <Text key={row.rate}>
                  {row.rate}%対象（税抜）{row.taxable.toLocaleString("ja-JP")}円 / 消費税{" "}
                  {row.tax.toLocaleString("ja-JP")}円
                </Text>
              ))}
            </View>
          ) : null}
        </View>

        <Text style={styles.footer} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} fixed />
      </Page>
    </Document>
  );
}
