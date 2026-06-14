import type {
  ClientStripItem,
  DocumentWithClient,
  MoneyAlertData,
  Task,
} from "@/lib/types";

export function buildMoneyAlertData(
  documents: DocumentWithClient[],
  unrepliedCount: number,
  now = new Date(),
): MoneyAlertData {
  const alertStatuses = ["draft", "sent", "overdue"];
  const items = documents
    .filter((doc) => alertStatuses.includes(doc.status))
    .slice(0, 5)
    .map((doc) => ({
      id: doc.id,
      clientName: doc.clients?.name ?? null,
      docType: doc.doc_type,
      status: doc.status,
      amount: doc.amount,
      dueDate: doc.due_date,
      title: doc.title,
      documentNumber: doc.document_number,
    }));

  const overdueCount = documents.filter(
    (doc) =>
      doc.due_date &&
      new Date(doc.due_date).getTime() < now.getTime() &&
      doc.status !== "paid",
  ).length;

  return {
    draftCount: documents.filter((doc) => doc.status === "draft").length,
    sentCount: documents.filter((doc) => doc.status === "sent").length,
    overdueCount,
    unrepliedCount,
    items,
  };
}

export function buildClientStripItems(
  clients: Array<{
    id: string;
    name: string;
    last_contact_at: string | null;
  }>,
  tasks: Task[],
  documents: DocumentWithClient[],
): ClientStripItem[] {
  return clients.map((client) => {
    const openTaskCount = tasks.filter(
      (task) =>
        task.client_id === client.id &&
        task.status !== "done" &&
        !task.is_outsourced,
    ).length;

    const latestDoc = documents
      .filter((doc) => doc.client_id === client.id)
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )[0];

    return {
      id: client.id,
      name: client.name,
      openTaskCount,
      lastContactAt: client.last_contact_at,
      documentStatus: latestDoc?.status ?? null,
    };
  });
}

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
