import { google } from "googleapis";
import { createAdminClient } from "@/lib/supabase/admin";

type GoogleAuthClient = NonNullable<Parameters<typeof google.gmail>[0]["auth"]>;

export type UnrepliedThread = {
  threadId: string;
  subject: string;
  from: string;
  fromEmail: string;
  snippet: string;
  internalDate: string;
  clientId: string | null;
};

function extractEmail(fromHeader: string): string {
  const match = fromHeader.match(/<([^>]+)>/);
  return (match?.[1] ?? fromHeader).trim().toLowerCase();
}

export async function fetchUnrepliedThreads(
  auth: GoogleAuthClient,
  userEmail: string,
  clientEmailMap: Map<string, string>,
): Promise<UnrepliedThread[]> {
  const gmail = google.gmail({ version: "v1", auth });
  const normalizedEmail = userEmail.toLowerCase();

  const { data: listData } = await gmail.users.threads.list({
    userId: "me",
    q: "in:inbox -category:promotions -category:social -category:updates",
    maxResults: 30,
  });

  const threads = listData.threads ?? [];
  const unreplied: UnrepliedThread[] = [];

  for (const thread of threads) {
    if (!thread.id) continue;

    const { data: threadData } = await gmail.users.threads.get({
      userId: "me",
      id: thread.id,
      format: "metadata",
      metadataHeaders: ["From", "Subject", "Date"],
    });

    const messages = threadData.messages ?? [];
    const lastMessage = messages[messages.length - 1];
    if (!lastMessage) continue;

    const headers = lastMessage.payload?.headers ?? [];
    const from =
      headers.find((h) => h.name?.toLowerCase() === "from")?.value ?? "";
    const subject =
      headers.find((h) => h.name?.toLowerCase() === "subject")?.value ??
      "(件名なし)";

    const fromEmail = extractEmail(from);
    if (fromEmail === normalizedEmail) continue;

    const clientId = clientEmailMap.get(fromEmail) ?? null;
    if (!clientId) continue;

    unreplied.push({
      threadId: thread.id,
      subject,
      from,
      fromEmail,
      snippet: lastMessage.snippet ?? "",
      internalDate: lastMessage.internalDate ?? new Date().toISOString(),
      clientId,
    });
  }

  return unreplied;
}

export async function updateClientLastContact(
  organizationId: string,
  threads: UnrepliedThread[],
) {
  const admin = createAdminClient();
  const { data: clients } = await admin
    .from("clients")
    .select("id, email")
    .eq("organization_id", organizationId);

  if (!clients?.length) return;

  for (const thread of threads) {
    if (thread.clientId) {
      await admin
        .from("clients")
        .update({ last_contact_at: new Date().toISOString() })
        .eq("id", thread.clientId);
      continue;
    }

    const fromEmail = thread.fromEmail;
    const client = clients.find((c) => c.email?.toLowerCase() === fromEmail);
    if (!client) continue;

    await admin
      .from("clients")
      .update({ last_contact_at: new Date().toISOString() })
      .eq("id", client.id);
  }
}

export async function createDraftReply(
  auth: GoogleAuthClient,
  params: {
    to: string;
    subject: string;
    body: string;
    threadId?: string;
  },
) {
  const gmail = google.gmail({ version: "v1", auth });
  const message = [
    `To: ${params.to}`,
    `Subject: ${params.subject}`,
    "Content-Type: text/plain; charset=utf-8",
    "",
    params.body,
  ].join("\n");

  const encoded = Buffer.from(message)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const { data } = await gmail.users.drafts.create({
    userId: "me",
    requestBody: {
      message: {
        raw: encoded,
        threadId: params.threadId,
      },
    },
  });

  return data.id ?? null;
}

function encodeSubject(subject: string): string {
  const encoded = Buffer.from(subject, "utf-8").toString("base64");
  return `=?UTF-8?B?${encoded}?=`;
}

export async function createDraftWithAttachment(
  auth: GoogleAuthClient,
  params: {
    to: string;
    subject: string;
    body: string;
    attachment: { filename: string; content: Buffer; mimeType: string };
  },
) {
  const gmail = google.gmail({ version: "v1", auth });
  const boundary = `mixed_${Date.now()}`;
  const attachmentBase64 = params.attachment.content
    .toString("base64")
    .replace(/.{76}/g, "$&\r\n");

  const message = [
    `To: ${params.to}`,
    `Subject: ${encodeSubject(params.subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: 7bit",
    "",
    params.body,
    "",
    `--${boundary}`,
    `Content-Type: ${params.attachment.mimeType}; name="${params.attachment.filename}"`,
    `Content-Disposition: attachment; filename="${params.attachment.filename}"`,
    "Content-Transfer-Encoding: base64",
    "",
    attachmentBase64,
    `--${boundary}--`,
  ].join("\r\n");

  const encoded = Buffer.from(message)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const { data } = await gmail.users.drafts.create({
    userId: "me",
    requestBody: {
      message: { raw: encoded },
    },
  });

  return data.id ?? null;
}
