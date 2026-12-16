// Vérifie la connexion à PostgreSQL et à Cloudflare R2 (écriture, lecture publique, suppression).
import "dotenv/config";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import pg from "pg";
import { pgOptions } from "./pg-options.mjs";

let failed = false;
const ok = (m) => console.log(`✔ ${m}`);
const ko = (m) => { failed = true; console.error(`✘ ${m}`); };

for (const v of ["DATABASE_URL", "APP_URL", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_BASE_URL"]) if (!process.env[v]) ko(`Variable manquante : ${v}`);
if (!process.env.R2_ACCOUNT_ID && !process.env.R2_ENDPOINT) ko("Variable manquante : R2_ACCOUNT_ID");

if (process.env.DATABASE_URL) {
  const db = new pg.Client(pgOptions(process.env.DATABASE_URL));
  try {
    await db.connect();
    const t = (await db.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_name IN ('products','orders','users')")).rows[0].n;
    t === 3 ? ok("PostgreSQL : connecté, migrations appliquées") : ko("PostgreSQL : connecté mais migrations absentes (npm run db:migrate)");
  } catch (e) { ko(`PostgreSQL : ${e.message}`); } finally { await db.end().catch(() => {}); }
}

if (process.env.R2_BUCKET && process.env.R2_ACCESS_KEY_ID) {
  const s3 = new S3Client({
    region: process.env.R2_REGION || "auto", forcePathStyle: true,
    endpoint: process.env.R2_ENDPOINT || `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED",
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
  });
  const Key = `healthcheck/${Date.now()}.txt`;
  try {
    await s3.send(new PutObjectCommand({ Bucket: process.env.R2_BUCKET, Key, Body: "ok", ContentType: "text/plain" }));
    ok("R2 : écriture réussie");
    const res = await fetch(`${process.env.R2_PUBLIC_BASE_URL.replace(/\/+$/, "")}/${Key}`);
    res.ok ? ok("R2 : lecture publique réussie") : ko(`R2 : lecture publique impossible (HTTP ${res.status}) — vérifiez R2_PUBLIC_BASE_URL`);
    await s3.send(new DeleteObjectCommand({ Bucket: process.env.R2_BUCKET, Key }));
    ok("R2 : suppression réussie");
  } catch (e) { ko(`R2 : ${e.message}`); }
}
process.exit(failed ? 1 : 0);
