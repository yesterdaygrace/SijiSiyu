import type { ServerResponse } from "node:http";

const MAX_SSE_CLIENTS = 50;
const sseClients = new Set<ServerResponse>();

export function registerSSEClient(res: ServerResponse): boolean {
  if (sseClients.size >= MAX_SSE_CLIENTS) {
    return false;
  }
  sseClients.add(res);
  return true;
}

export function unregisterSSEClient(res: ServerResponse): void {
  sseClients.delete(res);
}

export function getSSEClientCount(): number {
  return sseClients.size;
}

export function broadcastEvent(eventType: string, data: unknown): void {
  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}
