import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';

interface ClientState {
  ws: WebSocket;
  viewport: { south: number; west: number; north: number; east: number } | null;
}

const clients = new Map<WebSocket, ClientState>();

let wss: WebSocketServer;

export function initWebSocket(server: Server): WebSocketServer {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    clients.set(ws, { ws, viewport: null });
    console.log(`[WS] Client connected (total: ${clients.size})`);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'set_viewport' && msg.data) {
          const client = clients.get(ws);
          if (client) {
            client.viewport = msg.data;
          }
        }
      } catch {
        // ignore invalid messages
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      console.log(`[WS] Client disconnected (total: ${clients.size})`);
    });

    ws.send(JSON.stringify({ type: 'connected', data: { message: 'OSINT Dashboard connected' } }));
  });

  return wss;
}

export function broadcast(type: string, data: unknown): void {
  const message = JSON.stringify({ type, data });
  for (const [ws] of clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  }
}

// Broadcast with viewport filtering + smart capping
// Prioritizes military/important items, then caps to maxItems
export function broadcastToViewport(
  type: string,
  items: Array<{ latitude: number; longitude: number; [key: string]: unknown }>,
  options?: { maxItems?: number; priorityKey?: string },
): void {
  const maxItems = options?.maxItems || 5000;
  const priorityKey = options?.priorityKey || 'isMilitary';

  for (const [ws, client] of clients) {
    if (ws.readyState !== WebSocket.OPEN) continue;

    let filtered = items;

    // Viewport filter
    if (client.viewport) {
      const { south, west, north, east } = client.viewport;
      filtered = items.filter(
        (item) =>
          item.latitude >= south &&
          item.latitude <= north &&
          item.longitude >= west &&
          item.longitude <= east,
      );
    }

    // Cap to maxItems, prioritizing military/important items
    if (filtered.length > maxItems) {
      const priority = filtered.filter(item => item[priorityKey] === true);
      const regular = filtered.filter(item => item[priorityKey] !== true);
      const regularSlots = maxItems - priority.length;

      if (regularSlots > 0) {
        // Evenly sample regular items
        const step = Math.ceil(regular.length / regularSlots);
        const sampled = regular.filter((_, i) => i % step === 0).slice(0, regularSlots);
        filtered = [...priority, ...sampled];
      } else {
        filtered = priority.slice(0, maxItems);
      }
    }

    if (filtered.length > 0) {
      ws.send(JSON.stringify({ type, data: filtered }));
    }
  }
}

export function getClientCount(): number {
  return clients.size;
}
