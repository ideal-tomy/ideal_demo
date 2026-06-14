import type { Client } from "@/lib/types";

function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, "");
}

export function matchClientByName(
  clientName: string | null | undefined,
  clients: Pick<Client, "id" | "name">[],
): string | null {
  if (!clientName?.trim()) return null;

  const normalizedInput = normalizeName(clientName);

  const exact = clients.find(
    (client) => normalizeName(client.name) === normalizedInput,
  );
  if (exact) return exact.id;

  const partial = clients.find((client) => {
    const normalizedClient = normalizeName(client.name);
    return (
      normalizedClient.includes(normalizedInput) ||
      normalizedInput.includes(normalizedClient)
    );
  });

  return partial?.id ?? null;
}
