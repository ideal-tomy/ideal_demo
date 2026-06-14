import { createAdminClient } from "@/lib/supabase/admin";

type ClientEmailRow = { id: string; email: string | null };
type ContactEmailRow = { client_id: string; email: string | null };

export function buildClientEmailMapFromRows(
  clients: ClientEmailRow[],
  contacts: ContactEmailRow[],
): Map<string, string> {
  const map = new Map<string, string>();

  for (const client of clients) {
    if (client.email) {
      map.set(client.email.toLowerCase(), client.id);
    }
  }

  for (const contact of contacts) {
    if (contact.email) {
      map.set(contact.email.toLowerCase(), contact.client_id);
    }
  }

  return map;
}

export async function buildClientEmailMap(
  organizationId: string,
): Promise<Map<string, string>> {
  const admin = createAdminClient();

  const [{ data: clients }, { data: contacts }] = await Promise.all([
    admin
      .from("clients")
      .select("id, email")
      .eq("organization_id", organizationId),
    admin
      .from("client_contacts")
      .select("client_id, email")
      .eq("organization_id", organizationId),
  ]);

  return buildClientEmailMapFromRows(clients ?? [], contacts ?? []);
}
