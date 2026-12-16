"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="text-2xl font-extrabold">Un problème est survenu</h1>
        <p className="mt-2 text-muted">Réessayez dans un instant. Si cela continue, contactez la boutique.</p>
        <button onClick={reset} className="btn-primary mt-6">Réessayer</button>
      </div>
    </main>
  );
}
