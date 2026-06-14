import React from "react";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { JP_FONT } from "@/lib/documents/pdf/fonts";
import type { ContractDocumentPayload } from "@/lib/documents/types";

const styles = StyleSheet.create({
  page: {
    fontFamily: JP_FONT,
    fontSize: 10,
    padding: 48,
    lineHeight: 1.6,
    color: "#111",
  },
  title: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 24,
    fontWeight: 700,
  },
  meta: {
    fontSize: 9,
    marginBottom: 20,
    textAlign: "right",
  },
  parties: {
    marginBottom: 20,
    fontSize: 9,
  },
  clause: {
    marginBottom: 12,
  },
  clauseHeading: {
    fontWeight: 700,
    marginBottom: 4,
  },
  signature: {
    marginTop: 40,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  signBox: {
    width: "45%",
    borderTopWidth: 1,
    borderTopColor: "#333",
    paddingTop: 8,
    fontSize: 9,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 48,
    right: 48,
    textAlign: "center",
    fontSize: 8,
    color: "#666",
  },
});

type Props = {
  payload: ContractDocumentPayload;
};

export function ContractJpDocument({ payload }: Props) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{payload.title}</Text>
        <Text style={styles.meta}>契約番号: {payload.document_number}</Text>

        <View style={styles.parties}>
          <Text>
            {payload.issuer.company_name}
            {payload.issuer.representative_name
              ? `（${payload.issuer.representative_name}）`
              : ""}
          </Text>
          <Text>と</Text>
          <Text>
            {payload.client.name}
            {payload.client.address ? `（${payload.client.address}）` : ""}
          </Text>
          <Text>は、以下のとおり契約を締結する。</Text>
          {payload.effective_date ? (
            <Text style={{ marginTop: 8 }}>契約開始日: {payload.effective_date}</Text>
          ) : null}
        </View>

        {payload.resolved_clauses.map((clause, index) => (
          <View key={index} style={styles.clause}>
            <Text style={styles.clauseHeading}>{clause.heading}</Text>
            <Text>{clause.body}</Text>
          </View>
        ))}

        <View style={styles.signature}>
          <View style={styles.signBox}>
            <Text>{payload.issuer.company_name}</Text>
            <Text>代表者　印</Text>
          </View>
          <View style={styles.signBox}>
            <Text>{payload.client.name}</Text>
            <Text>　印</Text>
          </View>
        </View>

        <Text style={styles.footer} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} fixed />
      </Page>
    </Document>
  );
}
