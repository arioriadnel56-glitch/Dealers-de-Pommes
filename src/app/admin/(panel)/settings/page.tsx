import { PasswordForm, SettingsForm } from "@/components/admin/simple-forms";
import { getSettingsFresh } from "@/lib/shop";

export const metadata = { title: "Paramètres" };

export default async function Settings() {
  const s = await getSettingsFresh();
  return (
    <div className="animate-rise space-y-8">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Paramètres de la boutique</h1>
      <SettingsForm s={s} />
      <section className="card p-4 sm:p-6"><h2 className="mb-4 font-bold">Sécurité du compte</h2><PasswordForm /></section>
    </div>
  );
}
