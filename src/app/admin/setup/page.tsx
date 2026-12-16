import { notFound } from "next/navigation";
import { SetupForm } from "@/components/admin/auth-forms";
import { db } from "@/lib/db";

export const metadata = { title: "Installation" };

export default async function SetupPage() {
  // Page invisible dès qu'un compte existe ou si aucun jeton n'est configuré.
  if (!process.env.SETUP_TOKEN || (await db.user.count()) > 0) notFound();
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm animate-rise">
        <h1 className="text-center text-xl font-extrabold">Première installation</h1>
        <p className="mb-6 mt-1 text-center text-sm text-muted">Créez le compte propriétaire avec le jeton défini dans SETUP_TOKEN.</p>
        <div className="card p-6 shadow-sm"><SetupForm /></div>
      </div>
    </main>
  );
}
