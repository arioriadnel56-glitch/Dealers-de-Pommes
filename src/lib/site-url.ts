/** URL publique du site : APP_URL, sinon le domaine Vercel, sinon localhost. Sans barre finale. */
export function appUrl() {
  const v = process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") || "http://localhost:3000";
  return v.replace(/\/+$/, "");
}

/** Mode présentation : pas d'indexation par Google tant que le site n'est pas sur son vrai domaine (NOINDEX=1 pour forcer, NOINDEX=0 pour lever). */
export function noIndex() {
  if (process.env.NOINDEX) return process.env.NOINDEX === "1";
  return appUrl().includes(".vercel.app");
}
