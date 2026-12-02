const order = { debug: 10, info: 20, warn: 30, error: 40 } as const;
type Level = keyof typeof order;

// Read LOG_LEVEL directly (not from env.ts) so pure modules and tests can import the logger.
const min = order[(process.env.LOG_LEVEL as Level | undefined) ?? "info"] ?? order.info;

function log(level: Level, msg: string, extra?: unknown) {
  if (order[level] < min) return;
  const line = { t: new Date().toISOString(), level, msg, ...(extra !== undefined ? { extra } : {}) };
  (level === "error" ? console.error : console.log)(JSON.stringify(line));
}

export const logger = {
  debug: (m: string, e?: unknown) => log("debug", m, e),
  info: (m: string, e?: unknown) => log("info", m, e),
  warn: (m: string, e?: unknown) => log("warn", m, e),
  error: (m: string, e?: unknown) =>
    log("error", m, e instanceof Error ? { message: e.message, stack: e.stack } : e),
};
