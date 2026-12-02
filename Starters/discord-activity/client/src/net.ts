import type { ClientMessage, ServerMessage } from "../../shared/protocol";

export type Net = { send: (msg: ClientMessage) => void; close: () => void };

/** WebSocket with capped exponential backoff. The hello message is re-sent on every reconnect. */
export function connect(hello: ClientMessage, onMessage: (msg: ServerMessage) => void, onStatus: (s: string) => void): Net {
  let ws: WebSocket | null = null;
  let attempt = 0;
  let closed = false;

  const open = () => {
    const url = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/ws`;
    ws = new WebSocket(url);
    ws.addEventListener("open", () => {
      attempt = 0;
      onStatus("connected");
      ws?.send(JSON.stringify(hello));
    });
    ws.addEventListener("message", (e) => {
      try {
        onMessage(JSON.parse(String(e.data)) as ServerMessage);
      } catch {
        /* ignore malformed frames */
      }
    });
    ws.addEventListener("close", () => {
      if (closed) return;
      const delay = Math.min(10_000, 500 * 2 ** attempt++) + Math.random() * 250;
      onStatus(`reconnecting in ${Math.round(delay / 1000)}s…`);
      setTimeout(open, delay);
    });
  };
  open();

  return {
    send: (msg) => {
      if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
    },
    close: () => {
      closed = true;
      ws?.close();
    },
  };
}
