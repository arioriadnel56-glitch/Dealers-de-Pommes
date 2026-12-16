import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="text-6xl font-extrabold text-brand">404</p>
        <h1 className="mt-3 text-2xl font-extrabold">Page introuvable</h1>
        <p className="mt-2 text-muted">Ce produit n'existe plus ou l'adresse est incorrecte.</p>
        <Link href="/" className="btn-primary mt-6">Retour à l'accueil</Link>
      </div>
    </main>
  );
}
