import React from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { ContractJpDocument } from "@/lib/documents/pdf/layouts/ContractJpDocument";
import { FinancialJpDocument } from "@/lib/documents/pdf/layouts/FinancialJpDocument";
import { registerJapaneseFont } from "@/lib/documents/pdf/fonts";
import type { DocumentPayload, LayoutKey } from "@/lib/documents/types";
import { isFinancialPayload } from "@/lib/documents/types";

export async function renderDocumentPdf(
  layoutKey: LayoutKey,
  docType: string,
  payload: DocumentPayload,
): Promise<Buffer> {
  registerJapaneseFont();

  if (layoutKey === "contract_jp_v1") {
    if (isFinancialPayload(payload)) {
      throw new Error("Contract layout requires contract payload.");
    }
    return renderToBuffer(<ContractJpDocument payload={payload} />);
  }

  if (!isFinancialPayload(payload)) {
    throw new Error("Financial layout requires financial payload.");
  }

  const financialDocType = docType === "quote" ? "quote" : "invoice";
  return renderToBuffer(
    <FinancialJpDocument docType={financialDocType} payload={payload} />,
  );
}
