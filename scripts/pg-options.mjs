// Options de connexion pg partagées par les scripts. Supabase : connexion chiffrée (TLS) sans vérification de la chaîne de certificats.
export function pgOptions(url) {
  if (!url) return { connectionString: url };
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
