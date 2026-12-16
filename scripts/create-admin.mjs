// Crée (ou réinitialise) un compte administrateur depuis le terminal du serveur.
// Usage : npm run admin:create -- --email a@b.com --name "Prénom" [--password ...]
// Sans --password, le mot de passe est demandé de façon masquée. Rien n'est codé en dur.
import "dotenv/config";
import { randomBytes, randomUUID, scrypt } from "node:crypto";
import readline from "node:readline";
import pg from "pg";
import { pgOptions } from "./pg-options.mjs";

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith("--") ? [...a, [v.slice(2), all[i + 1]]] : a), []));
const ask = (q, hidden) => new Promise((res) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) { rl._writeToOutput = (s) => { if (s.includes(q)) process.stdout.write(s); }; }
  rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write("\n"); res(a); });
});

const email = (args.email || (await ask("E-mail : "))).trim().toLowerCase();
const name = (args.name || (await ask("Nom : "))).trim();
const password = args.password || (await ask("Mot de passe (10 caractères min.) : ", true));
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name || password.length < 10) { console.error("Données invalides (e-mail, nom, mot de passe ≥ 10 caractères)."); process.exit(1); }

const salt = randomBytes(16);
const key = await new Promise((res, rej) => scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? rej(e) : res(k))));
const hash = `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;

const db = new pg.Client(pgOptions(process.env.DIRECT_URL || process.env.DATABASE_URL));
await db.connect();
try {
  const first = (await db.query("SELECT count(*)::int AS n FROM users")).rows[0].n === 0;
  await db.query(
    `INSERT INTO users (id, email, name, password_hash, role) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name`,
    [randomUUID(), email, name, hash, first ? "OWNER" : "ADMIN"],
  );
  await db.query("DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = $1)", [email]);
  console.log(`Compte ${email} prêt.`);
} finally { await db.end(); }
