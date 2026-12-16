import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkBucket, r2Configured } from "@/lib/r2";

export const dynamic = "force-dynamic";

/** Sonde de santé : état de PostgreSQL et de R2 (aucun détail sensible exposé). */
export async function GET() {
  const status: Record<string, string> = {};
  try { await db.$queryRaw`SELECT 1`; status.database = "ok"; } catch { status.database = "error"; }
  if (!r2Configured()) status.storage = "not_configured";
  else { try { await checkBucket(); status.storage = "ok"; } catch { status.storage = "error"; } }
  const healthy = status.database === "ok" && status.storage === "ok";
  return NextResponse.json({ healthy, ...status }, { status: healthy ? 200 : 503 });
}
