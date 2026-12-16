// Options de connexion pg partagées par les scripts (Supabase : TLS actif, certificat du pooler non vérifié).
export function pgOptions(url = process.env.DIRECT_URL || process.env.DATABASE_URL) {
  const supabase = /supabase\.(co|com)/.test(url || "");
  const connectionString = supabase ? url.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, "") : url;
  return supabase ? { connectionString, ssl: { rejectUnauthorized: false } } : { connectionString };
}
