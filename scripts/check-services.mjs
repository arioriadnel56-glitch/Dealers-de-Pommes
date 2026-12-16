// Vérifie la connexion à PostgreSQL et à Cloudinary (envoi signé, lecture publique, suppression).
import "dotenv/config";
import { createHash } from "node:crypto";
import pg from "pg";
import { pgOptions } from "./pg-options.mjs";

let failed = false;
const ok = (m) => console.log(`✔ ${m}`);
const ko = (m) => { failed = true; console.error(`✘ ${m}`); };

for (const v of ["DATABASE_URL", "APP_URL"]) if (!process.env[v]) ko(`Variable manquante : ${v}`);
const m = /^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/.exec((process.env.CLOUDINARY_URL || "").trim());
const cld = m
  ? { apiKey: m[1], apiSecret: m[2], cloudName: m[3] }
  : { apiKey: process.env.CLOUDINARY_API_KEY, apiSecret: process.env.CLOUDINARY_API_SECRET, cloudName: process.env.CLOUDINARY_CLOUD_NAME };
if (!cld.cloudName || !cld.apiKey || !cld.apiSecret) ko("Variables manquantes : CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET");

if (process.env.DATABASE_URL) {
  const db = new pg.Client(pgOptions(process.env.DATABASE_URL));
  try {
    await db.connect();
    const t = (await db.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_name IN ('products','orders','users')")).rows[0].n;
    t === 3 ? ok("PostgreSQL : connecté, migrations appliquées") : ko("PostgreSQL : connecté mais migrations absentes (npm run db:migrate)");
  } catch (e) { ko(`PostgreSQL : ${e.message}`); } finally { await db.end().catch(() => {}); }
}

if (cld.cloudName && cld.apiKey && cld.apiSecret) {
  const auth = `Basic ${Buffer.from(`${cld.apiKey}:${cld.apiSecret}`).toString("base64")}`;
  const base = `https://api.cloudinary.com/v1_1/${cld.cloudName}`;
  const id = `healthcheck/${Date.now()}`;
  try {
    const ping = await fetch(`${base}/ping`, { headers: { Authorization: auth } });
    ping.ok ? ok("Cloudinary : clés valides") : ko(`Cloudinary : clés refusées (HTTP ${ping.status}) — vérifiez nom, clé et secret`);
    if (ping.ok) {
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = createHash("sha1").update(`public_id=${id}&timestamp=${timestamp}${cld.apiSecret}`).digest("hex");
      const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
      const form = new FormData();
      form.append("file", new Blob([png], { type: "image/png" }));
      form.append("public_id", id); form.append("timestamp", String(timestamp)); form.append("api_key", cld.apiKey); form.append("signature", signature);
      const up = await fetch(`${base}/image/upload`, { method: "POST", body: form });
      up.ok ? ok("Cloudinary : envoi signé réussi") : ko(`Cloudinary : envoi refusé (HTTP ${up.status})`);
      if (up.ok) {
        const res = await fetch(`https://res.cloudinary.com/${cld.cloudName}/image/upload/${id}`);
        res.ok ? ok("Cloudinary : lecture publique réussie") : ko(`Cloudinary : lecture publique impossible (HTTP ${res.status})`);
        const del = await fetch(`${base}/resources/image/upload?public_ids[]=${encodeURIComponent(id)}`, { method: "DELETE", headers: { Authorization: auth } });
        del.ok ? ok("Cloudinary : suppression réussie") : ko(`Cloudinary : suppression refusée (HTTP ${del.status})`);
      }
    }
  } catch (e) { ko(`Cloudinary : ${e.message}`); }
}
process.exit(failed ? 1 : 0);
