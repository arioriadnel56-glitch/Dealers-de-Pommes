import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";

export const SESSION_COOKIE = "dp_session";
const TTL_MS = 1000 * 60 * 60 * 24 * 14;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + TTL_MS);
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.session.create({ data: { id: sha(token), userId, expiresAt } });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !process.env.APP_URL?.startsWith("http://"),
    path: "/",
    expires: expiresAt,
  });
}

export const currentUser = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { id: sha(token) },
    include: { user: { select: { id: true, name: true, email: true, role: true } } },
  });
  return session && session.expiresAt > new Date() ? session.user : null;
});

/** À appeler dans CHAQUE page, action et route d'administration. */
export async function requireAdmin() {
  const user = await currentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) redirect("/admin/login");
  return user;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: sha(token) } });
  jar.delete(SESSION_COOKIE);
}

export const logActivity = (actor: string, message: string) => db.activityLog.create({ data: { actor, message } });
