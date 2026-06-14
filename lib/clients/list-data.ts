import type { Client, ClientListItem } from "@/lib/types";

type DomainRow = { client_id: string; hostname: string; environment: string };
type ServiceRow = { client_id: string; provider: string | null };
type TaskRow = { client_id: string | null; status: string };

export function buildClientListItems(
  clients: Client[],
  domains: DomainRow[],
  services: ServiceRow[],
  tasks: TaskRow[],
): ClientListItem[] {
  const domainsByClient = new Map<string, DomainRow[]>();
  for (const domain of domains) {
    const list = domainsByClient.get(domain.client_id) ?? [];
    list.push(domain);
    domainsByClient.set(domain.client_id, list);
  }

  const servicesByClient = new Map<string, ServiceRow[]>();
  for (const service of services) {
    const list = servicesByClient.get(service.client_id) ?? [];
    list.push(service);
    servicesByClient.set(service.client_id, list);
  }

  const openTasksByClient = new Map<string, number>();
  for (const task of tasks) {
    if (!task.client_id || task.status === "done") continue;
    openTasksByClient.set(
      task.client_id,
      (openTasksByClient.get(task.client_id) ?? 0) + 1,
    );
  }

  return clients.map((client) => {
    const clientDomains = domainsByClient.get(client.id) ?? [];
    const clientServices = servicesByClient.get(client.id) ?? [];
    const productionDomain =
      clientDomains.find((d) => d.environment === "production") ??
      clientDomains[0];

    const providers = [
      ...new Set(
        clientServices
          .map((s) => s.provider)
          .filter((p): p is string => Boolean(p && p !== "other")),
      ),
    ];

    return {
      ...client,
      domainCount: clientDomains.length,
      serviceCount: clientServices.length,
      openTaskCount: openTasksByClient.get(client.id) ?? 0,
      primaryDomain: productionDomain?.hostname ?? null,
      serviceProviders: providers,
    };
  });
}
