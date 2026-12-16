import "server-only";

type Meta = Record<string, unknown>;
const write = (level: "info" | "warn" | "error", event: string, meta: Meta = {}) =>
  console[level](JSON.stringify({ time: new Date().toISOString(), level, event, ...meta }));
const describe = (e: unknown) => (e instanceof Error ? { error: e.message, stack: e.stack } : { error: String(e) });

export const log = {
  info: (event: string, meta?: Meta) => write("info", event, meta),
  warn: (event: string, meta?: Meta) => write("warn", event, meta),
  error: (event: string, e: unknown, meta?: Meta) => write("error", event, { ...meta, ...describe(e) }),
};
