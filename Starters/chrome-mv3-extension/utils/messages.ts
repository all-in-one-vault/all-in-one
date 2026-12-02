/** Popup → content script */
export type ContentRequest =
  | { type: "count"; keyword: string }
  | { type: "highlight"; keyword: string }
  | { type: "clear" };

export type CountResult = { words: number; matches: number };

/** Content script → background */
export type BackgroundRequest = { type: "badge"; matches: number };

export function isContentRequest(msg: unknown): msg is ContentRequest {
  if (typeof msg !== "object" || msg === null || !("type" in msg)) return false;
  const m = msg as { type: unknown; keyword?: unknown };
  if (m.type === "clear") return true;
  return (m.type === "count" || m.type === "highlight") && typeof m.keyword === "string" && m.keyword.length <= 100;
}

export function isBackgroundRequest(msg: unknown): msg is BackgroundRequest {
  return (
    typeof msg === "object" &&
    msg !== null &&
    (msg as { type?: unknown }).type === "badge" &&
    Number.isInteger((msg as { matches?: unknown }).matches)
  );
}
