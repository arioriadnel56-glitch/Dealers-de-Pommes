// Vérifie la connexion à PostgreSQL et à stockage (écriture, lecture publique, suppression).
import "dotenv/config";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import pg from "pg";
import { pgOptions } from "./pg-options.mjs";

const S = (n) => process.env[`STORAGE_${n}`] || process.env[`R2_${n}`];

let failed = false;
const ok = (m) => console.log(`✔ ${m}`);
const ko = (m) => { failed = true; console.error(`✘ ${m}`); };

for (const v of ["DATABASE_URL"]) if (!process.env[v]) ko(`Variable manquante : ${v}`);
for (const v of ["ACCESS_KEY_ID", "SECRET_ACCESS_KEY", "BUCKET", "PUBLIC_BASE_URL"]) if (!S(v)) ko(`Variable manquante : STORAGE_${v}`);
if (!S("ENDPOINT") && !process.env.R2_ACCOUNT_ID) ko("Variable manquante : STORAGE_ENDPOINT");

if (process.env.DATABASE_URL) {
  const db = new pg.Client(pgOptions());
  try {
    await db.connect();
    const t = (await db.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_name IN ('products','orders','users')")).rows[0].n;
    t === 3 ? ok("PostgreSQL : connecté, migrations appliquées") : ko("PostgreSQL : connecté mais migrations absentes (npm run db:migrate)");
  } catch (e) { ko(`PostgreSQL : ${e.message}`); } finally { await db.end().catch(() => {}); }
}

if (S("BUCKET") && S("ACCESS_KEY_ID")) {
  const s3 = new S3Client({
    region: S("REGION") || "auto", forcePathStyle: true,
    endpoint: S("ENDPOINT") || `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED",
    credentials: { accessKeyId: S("ACCESS_KEY_ID"), secretAccessKey: S("SECRET_ACCESS_KEY") },
  });
  const Key = `healthcheck/${Date.now()}.txt`;
  try {
    await s3.send(new PutObjectCommand({ Bucket: S("BUCKET"), Key, Body: "ok", ContentType: "text/plain" }));
    ok("Stockage : écriture réussie");
    const res = await fetch(`${S("PUBLIC_BASE_URL").replace(/\/+$/, "")}/${Key}`);
    res.ok ? ok("Stockage : lecture publique réussie") : ko(`Stockage : lecture publique impossible (HTTP ${res.status}) — vérifiez STORAGE_PUBLIC_BASE_URL`);
    await s3.send(new DeleteObjectCommand({ Bucket: S("BUCKET"), Key }));
    ok("Stockage : suppression réussie");
  } catch (e) { ko(`Stockage : ${e.message}`); }
}
process.exit(failed ? 1 : 0);
