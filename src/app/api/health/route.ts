import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkCloudinary, cloudinaryConfigured } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

/** Sonde de santé : état de PostgreSQL et de Cloudinary (aucun détail sensible exposé). */
export async function GET() {
  const status: Record<string, string> = {};
  try { await db.$queryRaw`SELECT 1`; status.database = "ok"; } catch { status.database = "error"; }
  if (!cloudinaryConfigured()) status.storage = "not_configured";
  else { try { await checkCloudinary(); status.storage = "ok"; } catch { status.storage = "error"; } }
  const healthy = status.database === "ok" && status.storage === "ok";
  return NextResponse.json({ healthy, ...status }, { status: healthy ? 200 : 503 });
}
