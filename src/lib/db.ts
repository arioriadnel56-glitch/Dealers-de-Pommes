import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForDb = globalThis as unknown as { prisma?: PrismaClient };

function create() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL n'est pas défini.");
  // Supabase : le certificat du pooler n'est pas dans le magasin de Node ; le chiffrement TLS reste actif.
  const supabase = /supabase\.(co|com)/.test(connectionString);
  const url = supabase ? connectionString.replace(/([?&])sslmode=[^&]*&?/, "$1").replace(/[?&]$/, "") : connectionString;
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url, ...(supabase ? { ssl: { rejectUnauthorized: false } } : {}), max: Number(process.env.DB_POOL_MAX) || (process.env.VERCEL ? 3 : 10), idleTimeoutMillis: 20_000 }) });
}

// Création paresseuse : le build ne nécessite aucune base de données.
export const db = new Proxy({} as PrismaClient, {
  get(_t, prop) {
    const client = (globalForDb.prisma ??= create());
    const value = Reflect.get(client, prop);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
