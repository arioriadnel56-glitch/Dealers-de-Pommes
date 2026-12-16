"use server";
import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { createSession, destroySession, logActivity, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { log } from "@/lib/log";
import { hashPassword, verifyPassword } from "@/lib/password";
import { clear, clientIp, hit } from "@/lib/rate-limit";
import { firstError, loginSchema, newUserSchema, password } from "@/lib/validation";

export type FormState = { error?: string; ok?: string } | undefined;

// Hash factice : le temps de réponse ne révèle pas si l'e-mail existe.
const DUMMY = `scrypt$${Buffer.alloc(16).toString("base64")}$${Buffer.alloc(64).toString("base64")}`;

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: "E-mail ou mot de passe incorrect." };
  const { email, password: pwd } = parsed.data;
  const ip = await clientIp();
  const emailKey = `login:email:${email}`;
  if (!(await hit(`login:ip:${ip}`, 20, 900)) || !(await hit(emailKey, 6, 900))) {
    return { error: "Trop de tentatives. Réessayez dans 15 minutes." };
  }
  const user = await db.user.findUnique({ where: { email } });
  const ok = await verifyPassword(pwd, user?.passwordHash ?? DUMMY);
  if (!user || !ok) {
    log.warn("auth.login_failed", { ip });
    return { error: "E-mail ou mot de passe incorrect." };
  }
  await clear(emailKey);
  await createSession(user.id);
  await logActivity(user.name, "Connexion à l'administration");
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

const sameToken = (a: string, b: string) => {
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
};

/** Création du premier administrateur : jeton secret de l'environnement + aucun compte existant. */
export async function setupFirstAdmin(_: FormState, fd: FormData): Promise<FormState> {
  const expected = process.env.SETUP_TOKEN;
  if (!expected || expected.length < 24) return { error: "SETUP_TOKEN n'est pas configuré sur le serveur (24 caractères minimum)." };
  if (!(await hit(`setup:${await clientIp()}`, 8, 900))) return { error: "Trop de tentatives. Réessayez plus tard." };
  if (!sameToken(String(fd.get("token") ?? ""), expected)) return { error: "Jeton d'initialisation incorrect." };
  const parsed = newUserSchema.safeParse({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: firstError(parsed.error) };
  if (parsed.data.password !== fd.get("confirm")) return { error: "Les mots de passe ne correspondent pas." };

  const passwordHash = await hashPassword(parsed.data.password);
  const created = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(7001)`;
    if ((await tx.user.count()) > 0) return null;
    return tx.user.create({ data: { name: parsed.data.name, email: parsed.data.email, passwordHash, role: "OWNER" } });
  });
  if (!created) return { error: "Un administrateur existe déjà. Cette page est désactivée." };
  await createSession(created.id);
  await logActivity(created.name, "Création du compte propriétaire");
  log.info("auth.first_admin_created");
  redirect("/admin");
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireAdmin();
  if (!(await hit(`pwd:${user.id}`, 5, 900))) return { error: "Trop de tentatives." };
  const current = String(fd.get("current") ?? "");
  const next = password.safeParse(fd.get("next"));
  if (!next.success) return { error: firstError(next.error) };
  if (next.data !== fd.get("confirm")) return { error: "Les mots de passe ne correspondent pas." };
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(current, row.passwordHash))) return { error: "Mot de passe actuel incorrect." };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next.data) } });
  await db.session.deleteMany({ where: { userId: user.id } });
  await createSession(user.id);
  await logActivity(user.name, "Mot de passe modifié");
  return { ok: "Mot de passe modifié. Les autres appareils sont déconnectés." };
}
