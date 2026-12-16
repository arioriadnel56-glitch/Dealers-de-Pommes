export const metadata = { title: "Hors connexion" };

export default function Offline() {
  return (
    <main className="container-x grid min-h-[70dvh] place-items-center text-center">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Vous êtes hors connexion</h1>
        <p className="mx-auto mt-3 max-w-sm text-ink/65">Vérifiez votre connexion internet puis réessayez. Votre panier est conservé sur cet appareil.</p>
        <a href="/" className="btn-primary mt-6 inline-flex">Réessayer</a>
      </div>
    </main>
  );
}
