import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/auth-forms";
import { BrandMark } from "@/components/brand-mark";
import { currentUser } from "@/lib/auth";
import { getSettings } from "@/lib/shop";
import { db } from "@/lib/db";

export const metadata = { title: "Connexion" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/admin");
  const settings = await getSettings();
  const firstRun = (await db.user.count()) === 0;
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm animate-rise">
        <div className="flex justify-center"><BrandMark s={settings} className="h-12 max-w-[12rem]" /></div>
        <p className="mb-6 mt-2 text-center text-sm text-muted">Espace administrateur</p>
        <div className="card p-6 shadow-sm">
          <LoginForm />
          {firstRun && <p className="mt-4 text-center text-sm"><a href="/admin/setup" className="font-semibold text-brand hover:underline">Première installation : créer le compte propriétaire</a></p>}
        </div>
      </div>
    </main>
  );
}
