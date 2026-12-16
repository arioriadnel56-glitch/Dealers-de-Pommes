import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { pgOptions } from "./pg-options";
import { PrismaClient } from "@/generated/prisma/client";

const globalForDb = globalThis as unknown as { prisma?: PrismaClient };

function create() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL n'est pas défini.");
  return new PrismaClient({ adapter: new PrismaPg({ ...pgOptions(connectionString), max: Number(process.env.DB_POOL_MAX) || (process.env.VERCEL ? 3 : 10), idleTimeoutMillis: 20_000 }) });
}

// Création paresseuse : le build ne nécessite aucune base de données.
export const db = new Proxy({} as PrismaClient, {
  get(_t, prop) {
    const client = (globalForDb.prisma ??= create());
    const value = Reflect.get(client, prop);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
