import type { PoolConfig } from "pg";

/** Supabase : connexion chiffrée (TLS) sans vérification de la chaîne de certificats (autorité propre à Supabase). */
export function pgOptions(url: string): PoolConfig {
  try {
    const u = new URL(url);
    if (/\.supabase\.(co|com)$/.test(u.hostname)) {
      u.searchParams.delete("sslmode");
      u.searchParams.delete("pgbouncer");
      return { connectionString: u.toString(), ssl: { rejectUnauthorized: false } };
    }
  } catch {}
  return { connectionString: url };
}
