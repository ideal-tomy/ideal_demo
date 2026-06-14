import { PDFDocument, StandardFonts } from "pdf-lib";
import Anthropic from "@anthropic-ai/sdk";
import { createDraftReply } from "@/lib/google/gmail";
import { getGoogleAccessTokenForProfile, getGoogleAuthClient } from "@/lib/google/token";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Client, Profile } from "@/lib/types";

const DRAFT_MODEL = "claude-sonnet-4-20250514";

export async function createEmailDraft(params: {
  profile: Profile;
  client: Client;
  subject?: string;
  notes?: string;
  threadId?: string;
}) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("AI not configured.");

  const anthropic = new Anthropic({ apiKey });
  const message = await anthropic.messages.create({
    model: DRAFT_MODEL,
    max_tokens: 800,
    messages: [
      {
        role: "user",
        content: `クライアント ${params.client.name} へのフォローアップメール本文を日本語で作成してください。件名: ${params.subject ?? "進捗確認"}。補足: ${params.notes ?? "なし"}`,
      },
    ],
  });

  const textBlock = message.content.find((block) => block.type === "text");
  const emailBody =
    textBlock && textBlock.type === "text" ? textBlock.text : "";

  const { refreshToken } = await getGoogleAccessTokenForProfile(params.profile.id);
  const auth = await getGoogleAuthClient(refreshToken);
  const draftId = await createDraftReply(auth, {
    to: params.client.email ?? "",
    subject: params.subject ?? `${params.client.name}様へのご連絡`,
    body: emailBody,
    threadId: params.threadId,
  });

  return { draftId, body: emailBody };
}

export async function createInvoiceDocument(params: {
  profile: Profile;
  client: Client;
  amount: number;
  notes?: string;
}) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  page.drawText("INVOICE", { x: 50, y: 780, size: 24, font });
  page.drawText(`Client: ${params.client.name}`, { x: 50, y: 740, size: 14, font });
  page.drawText(`Amount: ${params.amount} JPY`, { x: 50, y: 710, size: 14, font });
  page.drawText(`Notes: ${params.notes ?? ""}`, { x: 50, y: 680, size: 12, font });

  const pdfBytes = await pdfDoc.save();
  const admin = createAdminClient();
  const storagePath = `${params.profile.organization_id}/${crypto.randomUUID()}.pdf`;

  const { error: uploadError } = await admin.storage
    .from("documents")
    .upload(storagePath, pdfBytes, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data: document, error: insertError } = await admin
    .from("documents")
    .insert({
      organization_id: params.profile.organization_id,
      client_id: params.client.id,
      doc_type: "invoice",
      status: "draft",
      amount: params.amount,
      payload: {},
      storage_path: storagePath,
      issued_at: new Date().toISOString().slice(0, 10),
    })
    .select("*")
    .single();

  if (insertError) throw insertError;
  return document;
}
