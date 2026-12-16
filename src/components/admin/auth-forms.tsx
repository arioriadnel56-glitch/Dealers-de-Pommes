"use client";
import { useForm } from "./use-form";

import { login, setupFirstAdmin, changePassword, type FormState } from "@/app/admin/auth-actions";

export function Alert({ state }: { state: FormState }) {
  if (state?.error) return <p role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{state.error}</p>;
  if (state?.ok) return <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">{state.ok}</p>;
  return null;
}

export function LoginForm() {
  const [state, action, pending] = useForm(login);
  return (
    <form onSubmit={action} className="space-y-4">
      <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required autoComplete="username" className="field" /></div>
      <div><label className="label" htmlFor="password">Mot de passe</label><input id="password" name="password" type="password" required autoComplete="current-password" className="field" /></div>
      <Alert state={state} />
      <button disabled={pending} className="btn-primary w-full">{pending ? "Connexion…" : "Se connecter"}</button>
    </form>
  );
}

export function SetupForm() {
  const [state, action, pending] = useForm(setupFirstAdmin);
  return (
    <form onSubmit={action} className="space-y-4">
      <div><label className="label" htmlFor="token">Jeton d'initialisation</label><input id="token" name="token" type="password" required autoComplete="off" className="field" /></div>
      <div><label className="label" htmlFor="name">Votre nom</label><input id="name" name="name" required className="field" /></div>
      <div><label className="label" htmlFor="email">E-mail</label><input id="email" name="email" type="email" required className="field" /></div>
      <div><label className="label" htmlFor="password">Mot de passe (10 caractères min.)</label><input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" className="field" /></div>
      <div><label className="label" htmlFor="confirm">Confirmer</label><input id="confirm" name="confirm" type="password" required minLength={10} autoComplete="new-password" className="field" /></div>
      <Alert state={state} />
      <button disabled={pending} className="btn-primary w-full">{pending ? "Création…" : "Créer le compte propriétaire"}</button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useForm(changePassword);
  return (
    <form onSubmit={action} className="grid gap-4 sm:grid-cols-3">
      <div><label className="label" htmlFor="current">Mot de passe actuel</label><input id="current" name="current" type="password" required autoComplete="current-password" className="field" /></div>
      <div><label className="label" htmlFor="next">Nouveau (10 min.)</label><input id="next" name="next" type="password" required minLength={10} autoComplete="new-password" className="field" /></div>
      <div><label className="label" htmlFor="confirmp">Confirmer</label><input id="confirmp" name="confirm" type="password" required minLength={10} autoComplete="new-password" className="field" /></div>
      <div className="sm:col-span-3 space-y-3"><Alert state={state} /><button disabled={pending} className="btn-dark">{pending ? "…" : "Changer le mot de passe"}</button></div>
    </form>
  );
}
