import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

export async function clientIp() {
  const h = await headers();
  return (h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0] || "local").trim().slice(0, 64);
}

/** Compteur atomique en base : fonctionne aussi avec plusieurs instances. */
export async function hit(key: string, max: number, windowSeconds: number) {
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limits (key, count, reset_at)
    VALUES (${key}, 1, (now() AT TIME ZONE 'utc') + make_interval(secs => ${windowSeconds}::int))
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.reset_at < (now() AT TIME ZONE 'utc') THEN 1 ELSE rate_limits.count + 1 END,
      reset_at = CASE WHEN rate_limits.reset_at < (now() AT TIME ZONE 'utc') THEN EXCLUDED.reset_at ELSE rate_limits.reset_at END
    RETURNING count`;
  if (Math.random() < 0.02) await db.rateLimit.deleteMany({ where: { resetAt: { lt: new Date() } } }); // purge des compteurs expirés
  return Number(rows[0]!.count) <= max;
}

export const clear = (key: string) => db.rateLimit.deleteMany({ where: { key } });
